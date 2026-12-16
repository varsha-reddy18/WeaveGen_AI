import { useEffect, useRef, useState } from 'react'
import { FileDown, Calculator, Grid3x3, Palette, Layers, Ruler, Info, ArrowRight } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'

const TOOLS = [
  {
    id: 'specs',
    label: 'Design Specifications',
    desc: 'Get technical details, product type, motif, region, symmetry, and dimensions.',
    cta: 'View Specifications',
    icon: Ruler,
    tint: 'bg-burgundy/10 text-burgundy',
  },
  {
    id: 'weave',
    label: 'Weave Simulation',
    desc: 'Preview a visual interlacing warp/weft structure for your chosen color palette.',
    cta: 'Run Simulation',
    icon: Grid3x3,
    tint: 'bg-sky-100 text-sky-800',
  },
  {
    id: 'colors',
    label: 'Color Codes',
    desc: 'Get exact HEX and RGB color references for dyeing and palette matching.',
    cta: 'View Color Palette',
    icon: Palette,
    tint: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'repeat',
    label: 'Pattern Repeat',
    desc: 'View repeat dimensions, horizontal/vertical counts per meter, and seamless tiling.',
    cta: 'Configure Repeats',
    icon: Layers,
    tint: 'bg-orange-100 text-orange-800',
  },
  {
    id: 'export',
    label: 'Export for Production',
    desc: 'Download design assets and specification sheets in PNG, JPG, or PDF formats.',
    cta: 'Download Files',
    icon: FileDown,
    tint: 'bg-indigo-100 text-indigo-800',
  },
  {
    id: 'cost',
    label: 'Cost Estimation',
    desc: 'Estimate planning cost based on fabric quantity, material rate, labour, and complexity.',
    cta: 'Calculate Estimate',
    icon: Calculator,
    tint: 'bg-rose-100 text-rose-800',
  },
]

export default function ProductionToolsPage() {
  const { selectedVariation, selectedProduct, selectedRegion, conditions } = useWorkflow()
  const [activeTool, setActiveTool] = useState('specs')
  const panelRef = useRef(null)
  const [specs, setSpecs] = useState(null)
  const [repeatW, setRepeatW] = useState(12)
  const [repeatH, setRepeatH] = useState(12)
  const [fabricMeters, setFabricMeters] = useState(6)
  const [materialRate, setMaterialRate] = useState(350)
  const [labourCost, setLabourCost] = useState(1200)
  const [complexity, setComplexity] = useState('Medium')
  const [extraCost, setExtraCost] = useState(250)
  const [estimate, setEstimate] = useState(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    api
      .post('/api/production/specifications', {
        product_type: selectedProduct,
        motif: conditions.motif,
        region: selectedRegion,
        colors: conditions.colors,
        symmetry: conditions.symmetry,
        pattern_density: conditions.pattern_density,
        repeat_width_cm: repeatW,
        repeat_height_cm: repeatH,
      })
      .then(res => setSpecs(res.data))
      .catch(() => {})
  }, [selectedProduct, selectedRegion, conditions, repeatW, repeatH])

  useEffect(() => {
    api
      .post('/api/production/cost-estimate', {
        fabric_meters: fabricMeters,
        material_cost_per_meter: materialRate,
        labour_cost: labourCost,
        complexity,
        additional_charges: extraCost,
      })
      .then(res => setEstimate(res.data))
      .catch(() => {})
  }, [fabricMeters, materialRate, labourCost, complexity, extraCost])

  const selectTool = id => {
    setActiveTool(id)
    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  const handleExportPdf = async () => {
    setExporting(true)
    try {
      const res = await api.post(
        '/api/production/export',
        {
          title: `${conditions.motif} ${selectedProduct}`,
          product_type: selectedProduct,
          motif: conditions.motif,
          region: selectedRegion,
          colors: conditions.colors,
          symmetry: conditions.symmetry,
          pattern_density: conditions.pattern_density,
          repeat_width_cm: repeatW,
          repeat_height_cm: repeatH,
          image_data_url: selectedVariation?.image_url || null,
          estimated_total: estimate?.estimated_total ?? null,
        },
        { responseType: 'blob' }
      )
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = 'weavegen-spec-sheet.pdf'
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadImage = ext => {
    if (!selectedVariation?.image_url) return
    const a = document.createElement('a')
    a.href = selectedVariation.image_url
    a.download = `weavegen-design.${ext}`
    a.click()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-burgundy">Production Tools</h1>
        <p className="mt-1 text-sm text-ink/65">
          Tools and information to support textile production and translate digital designs into handloom planning.
        </p>
      </div>

      {/* 3x2 Card Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map(({ id, label, desc, cta, icon: Icon, tint }) => {
          const active = activeTool === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectTool(id)}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-6 text-left shadow-soft transition hover:-translate-y-0.5 ${
                active ? 'border-burgundy ring-2 ring-burgundy/30' : 'border-beige hover:border-gold'
              }`}
            >
              <div>
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${tint}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-ink">{label}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/65">{desc}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy">
                {cta} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          )
        })}
      </div>

      {/* Active Tool Workspace */}
      <div ref={panelRef}>
        <Card className="p-6">
          {activeTool === 'specs' && specs && (
            <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div><span className="text-ink/55">Product Type</span><p className="font-semibold text-burgundy">{specs.product_type}</p></div>
              <div><span className="text-ink/55">Motif</span><p className="font-semibold text-burgundy">{specs.motif}</p></div>
              <div><span className="text-ink/55">Region</span><p className="font-semibold text-burgundy">{specs.region}</p></div>
              <div><span className="text-ink/55">Symmetry</span><p className="font-semibold text-burgundy">{specs.symmetry}</p></div>
              <div><span className="text-ink/55">Pattern Density</span><p className="font-semibold text-burgundy">{specs.pattern_density}</p></div>
              <div><span className="text-ink/55">Dimensions</span><p className="font-semibold text-burgundy">{specs.dimensions}</p></div>
            </div>
          )}

          {activeTool === 'weave' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2 rounded-xl border border-gold/60 bg-beige/70 p-3 text-xs text-ink/80">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                <span>Visual plain-weave interlacing simulation only — NOT a technically validated loom draft or jacquard punch card.</span>
              </div>
              <div className="mx-auto grid w-64 grid-cols-8 gap-0.5 rounded-xl border border-beige bg-beige p-2">
                {Array.from({ length: 64 }).map((_, idx) => {
                  const row = Math.floor(idx / 8)
                  const col = idx % 8
                  const warpOnTop = (row + col) % 2 === 0
                  return (
                    <div
                      key={idx}
                      className="h-6 rounded-sm"
                      style={{ backgroundColor: warpOnTop ? conditions.colors[0] || '#681C2B' : conditions.colors[1] || '#C6A15B' }}
                    />
                  )
                })}
              </div>
            </div>
          )}

          {activeTool === 'colors' && specs && (
            <div className="grid gap-4 sm:grid-cols-3">
              {specs.color_codes.map(c => (
                <div key={c.hex} className="flex items-center gap-3 rounded-xl border border-beige bg-cream/60 p-3">
                  <span className="h-12 w-12 shrink-0 rounded-xl border border-beige" style={{ backgroundColor: c.hex }} />
                  <div className="text-xs">
                    <p className="font-bold text-burgundy">{c.hex}</p>
                    <p className="text-ink/70">RGB({c.rgb.join(', ')})</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTool === 'repeat' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">Width (cm): <input type="number" min="4" max="60" value={repeatW} onChange={e => setRepeatW(Number(e.target.value))} className="w-20 rounded-lg border border-beige px-2 py-1" /></label>
                <label className="flex items-center gap-2">Height (cm): <input type="number" min="4" max="60" value={repeatH} onChange={e => setRepeatH(Number(e.target.value))} className="w-20 rounded-lg border border-beige px-2 py-1" /></label>
                {specs && <span className="text-ink/70">{specs.repeat.horizontal_repeats_per_meter} × {specs.repeat.vertical_repeats_per_meter} repeats/meter</span>}
              </div>
              <div className="grid w-72 grid-cols-3 gap-0.5 overflow-hidden rounded-xl border border-gold">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="h-24 bg-beige">
                    {selectedVariation?.image_url ? <img src={selectedVariation.image_url} alt="Repeat tile" className="h-full w-full object-cover" /> : null}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'cost' && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 text-sm">
                <label className="block">Fabric (meters)<input type="number" min="0.5" step="0.5" value={fabricMeters} onChange={e => setFabricMeters(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-beige px-3 py-2" /></label>
                <label className="block">Material cost / meter (INR)<input type="number" min="0" value={materialRate} onChange={e => setMaterialRate(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-beige px-3 py-2" /></label>
                <label className="block">Base labour cost (INR)<input type="number" min="0" value={labourCost} onChange={e => setLabourCost(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-beige px-3 py-2" /></label>
                <label className="block">Complexity<select value={complexity} onChange={e => setComplexity(e.target.value)} className="mt-1 w-full rounded-lg border border-beige px-3 py-2"><option>Low</option><option>Medium</option><option>High</option></select></label>
                <label className="block">Additional charges (INR)<input type="number" min="0" value={extraCost} onChange={e => setExtraCost(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-beige px-3 py-2" /></label>
              </div>
              {estimate && (
                <div className="flex flex-col justify-between rounded-2xl bg-cream p-5 text-sm">
                  <div className="space-y-2">
                    <div className="flex justify-between"><span>Material Total</span><strong>INR {estimate.material_total.toLocaleString()}</strong></div>
                    <div className="flex justify-between"><span>Labour (×{estimate.complexity_multiplier})</span><strong>INR {estimate.adjusted_labour.toLocaleString()}</strong></div>
                    <div className="flex justify-between"><span>Additional Charges</span><strong>INR {estimate.additional_charges.toLocaleString()}</strong></div>
                    <hr className="border-beige" />
                    <div className="flex justify-between text-lg text-burgundy"><span>Estimated Total</span><strong>INR {estimate.estimated_total.toLocaleString()}</strong></div>
                  </div>
                  <p className="mt-4 text-[11px] text-ink/60">{estimate.disclaimer}</p>
                </div>
              )}
            </div>
          )}

          {activeTool === 'export' && (
            <div className="space-y-4">
              <p className="text-sm text-ink/75">
                Download a complete PDF production specification sheet or export your active pattern image.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button type="button" disabled={exporting} onClick={handleExportPdf}>
                  <FileDown className="h-4 w-4" /> {exporting ? 'Generating PDF...' : 'Export PDF Spec Sheet'}
                </Button>
                <Button type="button" variant="secondary" disabled={!selectedVariation?.image_url} onClick={() => handleDownloadImage('png')}>
                  Download PNG
                </Button>
                <Button type="button" variant="secondary" disabled={!selectedVariation?.image_url} onClick={() => handleDownloadImage('jpg')}>
                  Download JPG
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
