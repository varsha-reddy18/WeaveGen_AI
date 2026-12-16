import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, RefreshCw, Info, ArrowRight } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import EmptyState from '../components/common/EmptyState'

export default function VariationsPage() {
  const navigate = useNavigate()
  const { job, setJob, conditions, selectedVariation, setSelectedVariation } = useWorkflow()
  const [loading, setLoading] = useState(false)

  const handleGenerateMore = async () => {
    setLoading(true)
    try {
      const { data } = await api.post('/api/generation/generate', {
        ...conditions,
        num_variations: 6,
        allow_procedural_preview: true,
      })
      setJob(data)
      setSelectedVariation(data.variations?.[0] || null)
    } finally {
      setLoading(false)
    }
  }

  if (!job?.variations?.length) {
    return (
      <Card className="p-8">
        <EmptyState
          title="No generated variations yet"
          description="Set your motif, colors, symmetry, and density on the Generate Design screen first."
          action={<Button to="/generate">Go to Generate Design</Button>}
        />
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Generated Design Variations</h1>
        <p className="mt-1 text-sm text-ink/65">Select a preferred variation to preview on a textile product</p>
      </div>

      {job.notice && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-gold/60 bg-beige/70 p-3.5 text-sm text-ink/85">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
          <span>{job.notice}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {job.variations.map(v => {
          const active = selectedVariation?.id === v.id
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVariation(v)}
              className={`group overflow-hidden rounded-2xl border bg-white text-left shadow-soft transition ${
                active ? 'border-burgundy ring-2 ring-burgundy' : 'border-beige hover:border-gold'
              }`}
            >
              <div className="relative h-52 bg-beige">
                <img src={v.image_url} alt={`Variation ${v.variation_index}`} className="h-full w-full object-cover" />
                {active && (
                  <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-burgundy text-cream">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-semibold text-burgundy">Variation {v.variation_index}</span>
                <span className="rounded-full bg-beige px-2.5 py-0.5 text-[11px] font-medium text-ink/70">
                  {v.is_ai_generated ? 'cGAN' : 'Preview'}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button type="button" variant="secondary" disabled={loading} onClick={handleGenerateMore}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Generating...' : 'Generate More'}
        </Button>
        <Button type="button" disabled={!selectedVariation} onClick={() => navigate('/product')}>
          Next: Select Product <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
