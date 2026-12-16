import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ArrowLeft, ArrowRight } from 'lucide-react'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import TextilePattern from '../components/common/TextilePattern'

const REGIONS = [
  { id: 'Telangana (Pochampally)', bg: '#7A1F2B', accent: '#F2E8D5', alt: '#C6A15B', palluType: 'diamond', bodyType: 'butta', borderType: 'temple' },
  { id: 'Andhra Pradesh (Mangalagiri)', bg: '#EFE5D8', accent: '#8B1E2D', alt: '#C6A15B', palluType: 'geometric', bodyType: 'geometric', borderType: 'geometric' },
  { id: 'Karnataka (Ilkal)', bg: '#8A1C3A', accent: '#E9C46A', alt: '#FAF6EF', palluType: 'temple', bodyType: 'butta', borderType: 'temple' },
  { id: 'West Bengal (Baluchari)', bg: '#4A1530', accent: '#E8D6A0', alt: '#C6A15B', palluType: 'paisley', bodyType: 'paisley', borderType: 'diamond' },
  { id: 'Gujarat (Patola)', bg: '#B3202F', accent: '#2A6F5C', alt: '#F2E8D5', palluType: 'diamond', bodyType: 'diamond', borderType: 'geometric' },
  { id: 'Tamil Nadu (Kanchipuram)', bg: '#6A1B6E', accent: '#E3B341', alt: '#FAF6EF', palluType: 'butta', bodyType: 'butta', borderType: 'temple' },
  { id: 'Odisha (Sambalpuri)', bg: '#2B1B17', accent: '#C0392B', alt: '#F2E8D5', palluType: 'diamond', bodyType: 'geometric', borderType: 'temple' },
  { id: 'Other Regions', bg: '#164E54', accent: '#E8D6A0', alt: '#FAF6EF', palluType: 'geometric', bodyType: 'butta', borderType: 'diamond' },
]

const COMPONENTS = [
  { id: 'pallu', title: 'Pallu (Decorative End)', subtitle: 'Heavy Traditional Pallu Motif • Gold Zari Interlacing' },
  { id: 'border', title: 'Border (Top & Bottom)', subtitle: 'Temple & Zari Weave • Width 9-inch Traditional' },
  { id: 'body', title: 'Body (Main Field)', subtitle: 'Allover Buttas & Field Repeat • Medium Density' },
  { id: 'pleats', title: 'Pleats & Blouse Piece', subtitle: 'Coordinated Running Border & Buttas' },
]

export default function RegionMappingPage() {
  const navigate = useNavigate()
  const { selectedRegion, setSelectedRegion, selectedVariation } = useWorkflow()
  const [activeComp, setActiveComp] = useState('pallu')
  const [enforceProportions, setEnforceProportions] = useState(true)
  const [coordinateTransition, setCoordinateTransition] = useState(true)
  const [modernFusion, setModernFusion] = useState(false)

  const regionObj = REGIONS.find(r => r.id === selectedRegion) || REGIONS[0]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-burgundy">Region &amp; Component Mapping</h1>
          <p className="mt-1 text-sm text-ink/65">
            Map distinct patterns, motifs, and traditional styles to saree components: Pallu, Border, Body, and Pleats.
          </p>
        </div>
        <p className="text-xs font-medium text-ink/60">
          Step 1: Product Selection • <strong className="text-burgundy">[Step 2: Region Mapping]</strong> • Step 3: Visualization
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Saree Design Layout Map */}
        <Card className="space-y-5 p-5 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-ink">Saree Design Layout Map</h2>

          {/* 3-Zone Unrolled Saree Strip */}
          <div className="rounded-2xl border border-beige bg-cream/70 p-4">
            <div className="mb-2 grid grid-cols-12 text-center text-[11px] font-medium text-ink/65">
              <span className="col-span-3">Pallu / Anchal (1.2m)</span>
              <span className="col-span-6">Body / Field (4.5m)</span>
              <span className="col-span-3">Border (Top &amp; Bottom)</span>
            </div>
            <div className="grid h-40 grid-cols-12 overflow-hidden rounded-xl border-2 border-gold shadow-soft">
              <button
                type="button"
                onClick={() => setActiveComp('pallu')}
                className={`col-span-3 relative overflow-hidden ${activeComp === 'pallu' ? 'ring-2 ring-inset ring-white' : ''}`}
              >
                <TextilePattern type={regionObj.palluType} bg={regionObj.bg} accent={regionObj.accent} alt={regionObj.alt} size={20} label="Pallu zone" />
              </button>
              <button
                type="button"
                onClick={() => setActiveComp('body')}
                className={`col-span-6 relative overflow-hidden border-x border-gold/60 ${activeComp === 'body' ? 'ring-2 ring-inset ring-white' : ''}`}
              >
                {selectedVariation?.image_url ? (
                  <img src={selectedVariation.image_url} alt="Body field pattern" className="h-full w-full object-cover" />
                ) : (
                  <TextilePattern type={regionObj.bodyType} bg={regionObj.bg} accent={regionObj.accent} alt={regionObj.alt} size={24} label="Body zone" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveComp('border')}
                className={`col-span-3 relative overflow-hidden ${activeComp === 'border' ? 'ring-2 ring-inset ring-white' : ''}`}
              >
                <TextilePattern type={regionObj.borderType} bg={regionObj.bg} accent={regionObj.alt} alt={regionObj.accent} size={18} label="Border zone" />
              </button>
            </div>
          </div>

          {/* 4 Component Callouts */}
          <div className="grid gap-3 sm:grid-cols-2">
            {COMPONENTS.map((c, idx) => {
              const active = activeComp === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveComp(c.id)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active ? 'border-burgundy bg-beige/55' : 'border-beige bg-cream/40 hover:border-gold'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-burgundy">{c.title}</span>
                    {active && <span className="rounded bg-burgundy px-1.5 py-0.5 text-[10px] font-semibold text-cream">Active</span>}
                  </div>
                  <p className="mt-1 text-[11px] text-ink/65">Region {idx + 1}: {c.subtitle}</p>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Right: Component Motif Assignment & Regional Heritage Rules Sync */}
        <div className="space-y-5 lg:col-span-5">
          <Card className="p-5">
            <h2 className="font-display text-lg font-bold text-ink">Component Motif Assignment</h2>
            <div className="mt-3 space-y-2.5">
              {COMPONENTS.map(c => {
                const active = activeComp === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveComp(c.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      active ? 'border-burgundy bg-beige/50' : 'border-beige bg-white hover:border-gold'
                    }`}
                  >
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-beige">
                      <TextilePattern type={regionObj.palluType} bg={regionObj.bg} accent={regionObj.accent} alt={regionObj.alt} size={14} label={c.title} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-burgundy">{c.title}</p>
                      <p className="truncate text-[11px] text-ink/65">{c.subtitle}</p>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-burgundy" />}
                  </button>
                )
              })}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-display text-lg font-bold text-ink">Regional Heritage Rules Sync</h2>
            <div>
              <label htmlFor="region-select" className="block text-xs font-medium text-ink/70">Regional Style</label>
              <select
                id="region-select"
                value={selectedRegion}
                onChange={e => setSelectedRegion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2 text-sm font-medium text-burgundy focus:border-burgundy focus:outline-none"
              >
                {REGIONS.map(r => (
                  <option key={r.id} value={r.id}>{r.id}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center justify-between">
                <span>Enforce authentic regional proportions</span>
                <input type="checkbox" checked={enforceProportions} onChange={e => setEnforceProportions(e.target.checked)} className="h-4 w-4 accent-burgundy" />
              </label>
              <label className="flex items-center justify-between">
                <span>Coordinate border-to-pallu transition</span>
                <input type="checkbox" checked={coordinateTransition} onChange={e => setCoordinateTransition(e.target.checked)} className="h-4 w-4 accent-burgundy" />
              </label>
              <label className="flex items-center justify-between">
                <span>Enable modern fusion layout</span>
                <input type="checkbox" checked={modernFusion} onChange={e => setModernFusion(e.target.checked)} className="h-4 w-4 accent-burgundy" />
              </label>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button type="button" variant="secondary" onClick={() => navigate('/product')}>
          <ArrowLeft className="h-4 w-4" /> Back: Product Selection
        </Button>
        <Button type="button" onClick={() => navigate('/visualize')}>
          Apply Mapping &amp; Generate Preview <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
