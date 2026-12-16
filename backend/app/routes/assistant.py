"""AI Design Assistant endpoint with configurable provider and honest local fallback."""
import httpx
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.config import get_settings
from app.database.dependencies import CurrentUser, get_current_user
from app.database.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = None


def _local_fallback_reply(msg: str) -> str:
    q = msg.lower()
    if "telangana" in q or "pochampally" in q:
        return (
            "For **Telangana (Pochampally)**-inspired handloom designs, try crisp geometric ikat diamonds, "
            "chevron borders, and stepped squares paired with deep burgundy (`#681C2B`), indigo (`#1F2F5C`), "
            "and antique gold (`#C6A15B`). Medium-to-high pattern density works especially well on saree borders and pallus."
        )
    if "color" in q or "palette" in q or "combination" in q:
        return (
            "Classic handloom palettes that balance contrast and warmth:\n"
            "- **Royal Burgundy & Gold**: `#681C2B`, `#C6A15B`, `#FAF6EF`\n"
            "- **Peacock Teal & Ochre**: `#164E54`, `#E9C46A`, `#FAF6EF`\n"
            "- **Kanchipuram Jewel**: `#6A1B6E`, `#E3B341`, `#45121F`\n"
            "Try running **Design Analysis** after generating to check K-Means cluster ratios."
        )
    if "modern" in q:
        return (
            "For a contemporary fusion look, reduce pattern density to **Low**, pick **Asymmetric/None** or **Horizontal** "
            "symmetry, keep 2–3 muted colors (like cream `#FAF6EF`, charcoal `#292323`, and muted gold `#C6A15B`), "
            "and visualize on a **Stole** or **Fabric (Meter)** template."
        )
    if "saree" in q:
        return (
            "For a balanced saree layout, use a **Low/Medium** density repeating **Butta** or **Floral** motif on the body, "
            "a high-contrast **Temple** or **Geometric** border, and a richer **Paisley** or **Traditional** pallu. "
            "Preview each zone separately using Full, Body, Border, and Pallu views in **Product Visualization**."
        )
    return (
        "Here are some handloom design tips you can explore in WeaveGen AI:\n"
        "- Pair traditional motifs (`Floral`, `Paisley`, `Temple`, `Butta`) with `Horizontal` or `Radial` symmetry.\n"
        "- Test palettes across `Saree`, `Dupatta`, `Stole`, and `Lehenga` templates.\n"
        "- Use **Design Analysis** to measure symmetry and edge density, then export a PDF spec sheet from **Production Tools**."
    )


@router.post("/chat")
def chat_assistant(payload: ChatRequest, user: CurrentUser = Depends(get_current_user)):
    """Reply using configured LLM provider (Gemini) or clearly-labeled local fallback."""
    settings = get_settings()
    provider = "local_fallback"
    configured = False
    reply = ""

    if settings.assistant_provider == "gemini" and settings.gemini_api_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={settings.gemini_api_key}"
            body = {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": (
                                    "You are the WeaveGen AI Handloom Design Assistant. Give concise, practical advice "
                                    "about Indian handloom motifs, regional styles, color palettes, symmetry, and saree design. "
                                    f"User question: {payload.message}"
                                )
                            }
                        ]
                    }
                ]
            }
            resp = httpx.post(url, json=body, timeout=20)
            resp.raise_for_status()
            data = resp.json()
            reply = data["candidates"][0]["content"]["parts"][0]["text"]
            provider = "gemini"
            configured = True
        except Exception as exc:
            reply = f"(External Gemini API call failed: {str(exc)[:80]}. Showing local guidance instead.)\n\n" + _local_fallback_reply(payload.message)
    else:
        reply = _local_fallback_reply(payload.message)

    conv_id = payload.conversation_id
    client = get_supabase_admin()
    if client is not None:
        try:
            if not conv_id:
                c_res = client.table("assistant_conversations").insert({
                    "user_id": user.id,
                    "title": payload.message[:60],
                }).execute()
                if c_res.data:
                    conv_id = c_res.data[0]["id"]
            if conv_id:
                client.table("assistant_messages").insert([
                    {"conversation_id": conv_id, "user_id": user.id, "role": "user", "content": payload.message, "provider": "user"},
                    {"conversation_id": conv_id, "user_id": user.id, "role": "assistant", "content": reply, "provider": provider},
                ]).execute()
        except Exception:
            pass

    return {
        "conversation_id": conv_id,
        "reply": reply,
        "provider": provider,
        "configured": configured,
        "notice": None if configured else "No external AI API key (GEMINI_API_KEY) is configured in backend/.env. Responding with built-in local handloom guidance.",
    }
