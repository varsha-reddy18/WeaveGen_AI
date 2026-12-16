import { useNavigate } from 'react-router-dom'
import { Check, ArrowLeft, ArrowRight } from 'lucide-react'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import TextilePattern from '../components/common/TextilePattern'
import heroLoomImg from '../assets/hero-loom.jpg'
import kurtaImg from '../assets/products/kurta.jpg'
import lehengaImg from '../assets/products/lehenga.jpg'
import fabricImg from '../assets/products/fabric.jpg'
import stoleImg from '../assets/products/stole.jpg'

const PRODUCTS = [
  {
    id: 'Saree',
    title: 'Saree Draping',
    tags: ['Full 6-Yard Drape', 'Classic Border & Pallu'],
    desc: 'Visualize the design across pleats, body, and pallu draping.',
    btnLabel: 'Select Saree',
    image: heroLoomImg,
  },
  {
    id: 'Other',
    title: 'Kurta / Kurti',
    tags: ['Straight Cut', 'A-Line / Classic'],
    desc: 'Visualize placements on yoke, sleeves, and side borders.',
    btnLabel: 'Select Kurta',
    image: kurtaImg,
  },
  {
    id: 'Lehenga',
    title: 'Lehenga Set',
    tags: ['Flared Skirt', 'Blouse & Dupatta'],
    desc: 'Visualize panel repeats, border flares, and ensemble styling.',
    btnLabel: 'Select Lehenga',
    image: lehengaImg,
  },
  {
    id: 'Dupatta',
    title: 'Dupatta / Scarf',
    tags: ['2.5-Meter Drape', 'End Borders'],
    desc: 'Visualize border patterns, corner motifs, and body symmetry.',
    btnLabel: 'Select Dupatta',
    type: 'paisley',
    bg: '#7A1F2B',
    accent: '#F2E8D5',
    alt: '#C6A15B',
  },
  {
    id: 'Fabric (Meter)',
    title: 'Fabric by the Meter',
    tags: ['Running Fabric', 'Yardage'],
    desc: 'Visualize continuous repeat pattern, width, and weave density.',
    btnLabel: 'Select Fabric',
    image: fabricImg,
  },
  {
    id: 'Stole',
    title: 'Stole & Nehru Jacket',
    tags: ["Men's / Unisex", 'Structured Fit'],
    desc: 'Visualize on jackets, stoles, and contemporary menswear.',
    btnLabel: 'Select Stole / Jacket',
    image: stoleImg,
  },
]

export default function ProductSelectionPage() {
  const navigate = useNavigate()
  const { selectedProduct, setSelectedProduct } = useWorkflow()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-burgundy">Select Product for Visualization</h1>
          <p className="mt-1 text-sm text-ink/65">
            Choose the textile product and garment silhouette to visualize your generated handloom design.
          </p>
        </div>
        <p className="text-xs font-medium text-ink/60">
          <strong className="text-burgundy">Step 1: Product Selection</strong> • Step 2: Region Mapping • Step 3: Visualization
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map(p => {
          const active = selectedProduct === p.id
          return (
            <div
              key={p.id}
              className={`grid grid-cols-5 overflow-hidden rounded-2xl border bg-white shadow-soft transition ${
                active ? 'border-burgundy ring-2 ring-burgundy/25' : 'border-beige hover:border-gold'
              }`}
            >
              {/* Left Product Garment Image */}
              <div className="col-span-2 min-h-[195px] bg-cream p-2.5">
                <div className="h-full overflow-hidden rounded-xl border border-beige bg-cream">
                  {p.image ? (
                    <img src={p.image} alt={p.title} className="h-full w-full object-cover" />
                  ) : (
                    <TextilePattern type={p.type} bg={p.bg} accent={p.accent} alt={p.alt} size={22} label={p.title} />
                  )}
                </div>
              </div>

              {/* Right Info & Action */}
              <div className="col-span-3 flex flex-col justify-between p-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">{p.title}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {p.tags.map(t => (
                      <span key={t} className="rounded-full bg-beige/70 px-2 py-0.5 text-[10px] font-medium text-ink/75">
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink/65">{p.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedProduct(p.id)}
                  className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-burgundy bg-beige/60 text-burgundy'
                      : 'border-beige bg-white text-ink hover:border-burgundy hover:text-burgundy'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  {p.btnLabel}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button type="button" variant="secondary" onClick={() => navigate('/variations')}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button type="button" onClick={() => navigate('/region')}>
          Next: Region Mapping <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
