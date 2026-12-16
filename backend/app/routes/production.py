"""Production tools: specifications, color codes, weave preview, cost estimator, PDF export."""
import base64
import io

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from pydantic import BaseModel, Field
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from app.database.dependencies import CurrentUser, get_current_user

router = APIRouter(prefix="/api/production", tags=["production"])


class SpecRequest(BaseModel):
    product_type: str = "Saree"
    motif: str = "Floral"
    region: str = "Telangana (Pochampally)"
    colors: list[str] = Field(default_factory=lambda: ["#681C2B", "#C6A15B", "#FAF6EF"])
    symmetry: str = "Horizontal"
    pattern_density: str = "Medium"
    repeat_width_cm: float = 12.0
    repeat_height_cm: float = 12.0


class CostRequest(BaseModel):
    fabric_meters: float = Field(default=6.0, ge=0.5, le=100.0)
    material_cost_per_meter: float = Field(default=350.0, ge=0.0)
    labour_cost: float = Field(default=1200.0, ge=0.0)
    complexity: str = "Medium"  # Low | Medium | High
    additional_charges: float = Field(default=250.0, ge=0.0)


class ExportRequest(SpecRequest):
    title: str = "WeaveGen Handloom Design"
    image_data_url: str | None = None
    estimated_total: float | None = None


def _hex_to_rgb(h: str) -> list[int]:
    c = (h or "").strip().lstrip("#")
    if len(c) != 6:
        return [104, 28, 43]
    try:
        return [int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)]
    except ValueError:
        return [104, 28, 43]


@router.post("/specifications")
def get_specifications(payload: SpecRequest, _user: CurrentUser = Depends(get_current_user)):
    return {
        "product_type": payload.product_type,
        "motif": payload.motif,
        "region": payload.region,
        "symmetry": payload.symmetry,
        "pattern_density": payload.pattern_density,
        "dimensions": "5.5m × 1.15m (standard saree)" if payload.product_type == "Saree" else f"Custom {payload.product_type}",
        "repeat": {
            "width_cm": payload.repeat_width_cm,
            "height_cm": payload.repeat_height_cm,
            "horizontal_repeats_per_meter": round(100.0 / max(1.0, payload.repeat_width_cm), 1),
            "vertical_repeats_per_meter": round(100.0 / max(1.0, payload.repeat_height_cm), 1),
        },
        "color_codes": [{"hex": h, "rgb": _hex_to_rgb(h)} for h in payload.colors],
        "weave_simulation_note": "Visual plain/twill simulation only — not a technically validated loom draft or jacquard punch card.",
    }


@router.post("/cost-estimate")
def estimate_cost(payload: CostRequest, _user: CurrentUser = Depends(get_current_user)):
    mult_map = {"Low": 1.0, "Medium": 1.25, "High": 1.6}
    mult = mult_map.get(payload.complexity, 1.25)
    material_total = round(payload.fabric_meters * payload.material_cost_per_meter, 2)
    adjusted_labour = round(payload.labour_cost * mult, 2)
    total = round(material_total + adjusted_labour + payload.additional_charges, 2)
    return {
        "currency": "INR",
        "material_total": material_total,
        "labour_base": payload.labour_cost,
        "complexity_multiplier": mult,
        "adjusted_labour": adjusted_labour,
        "additional_charges": payload.additional_charges,
        "estimated_total": total,
        "disclaimer": "Approximate planning estimate only — not an actual manufacturer quotation.",
    }


@router.post("/export")
def export_pdf(payload: ExportRequest, _user: CurrentUser = Depends(get_current_user)):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    c.setFillColorRGB(104 / 255, 28 / 255, 43 / 255)
    c.rect(0, height - 80, width, 80, fill=1, stroke=0)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(40, height - 48, "WeaveGen AI - Production Spec Sheet")
    c.setFont("Helvetica", 10)
    c.drawString(40, height - 66, f"Design: {payload.title}")

    y = height - 115
    c.setFillColorRGB(0.16, 0.14, 0.14)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(40, y, "Specifications")
    y -= 20
    c.setFont("Helvetica", 10)
    for label, val in [
        ("Product Type", payload.product_type),
        ("Motif", payload.motif),
        ("Region", payload.region),
        ("Symmetry", payload.symmetry),
        ("Pattern Density", payload.pattern_density),
        ("Repeat Dimensions", f"{payload.repeat_width_cm} cm × {payload.repeat_height_cm} cm"),
    ]:
        c.drawString(40, y, f"{label}: {val}")
        y -= 16

    y -= 10
    c.setFont("Helvetica-Bold", 12)
    c.drawString(40, y, "Color Palette (HEX / RGB)")
    y -= 22
    for h in payload.colors[:6]:
        rgb = _hex_to_rgb(h)
        c.setFillColorRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255)
        c.rect(40, y - 4, 18, 12, fill=1, stroke=1)
        c.setFillColorRGB(0.16, 0.14, 0.14)
        c.setFont("Helvetica", 10)
        c.drawString(66, y, f"{h}   RGB({rgb[0]}, {rgb[1]}, {rgb[2]})")
        y -= 18

    if payload.estimated_total is not None:
        y -= 10
        c.setFont("Helvetica-Bold", 11)
        c.drawString(40, y, f"Estimated Production Cost (planning only): INR {payload.estimated_total:,.2f}")
        y -= 16

    if payload.image_data_url and "," in payload.image_data_url:
        try:
            raw = base64.b64decode(payload.image_data_url.split(",", 1)[1])
            c.drawImage(ImageReader(io.BytesIO(raw)), 330, height - 340, width=220, height=220, preserveAspectRatio=True)
        except Exception:
            pass

    c.setFont("Helvetica-Oblique", 8)
    c.drawString(40, 36, "Note: Generated by WeaveGen AI for planning & academic demonstration. Not a loom punch-card or vendor quote.")
    c.save()

    return Response(
        content=buf.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="weavegen-spec-sheet.pdf"'},
    )
