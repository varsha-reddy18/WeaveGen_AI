import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, RefreshCw, Info, ArrowRight, Bookmark, CheckCircle2, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import EmptyState from '../components/common/EmptyState'

export default function VariationsPage() {
  const navigate = useNavigate()
  const { job, setJob, conditions, selectedVariation, setSelectedVariation, selectedProduct, selectedRegion } = useWorkflow()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedIds, setSavedIds] = useState({})
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const handleGenerateMore = async () => {
    setLoading(true)
    setError('')
    setMsg('')
    try {
      const { data } = await api.post('/api/generation/generate', {
        ...conditions,
        num_variations: 6,
        allow_procedural_preview: true,
      })
      setJob(data)
      setSelectedVariation(data.variations?.[0] || null)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not generate more variations.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSelected = async () => {
    if (!selectedVariation || saving) return
    setSaving(true)
    setError('')
    setMsg('')
    try {
      await api.post('/api/designs', {
        title: `${conditions.motif} Variation ${selectedVariation.variation_index}`,
        description: `Generated ${conditions.region} handloom pattern`,
        motif: conditions.motif,
        region: selectedRegion || conditions.region,
        product_type: selectedProduct || 'Saree',
        symmetry: conditions.symmetry,
        pattern_density: conditions.pattern_density,
        color_palette: conditions.colors,
        image_data_url: selectedVariation.image_url,
        is_ai_generated: Boolean(selectedVariation.is_ai_generated),
      })
      setSavedIds(prev => ({ ...prev, [selectedVariation.id]: true }))
      setMsg('Saved to My Designs!')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save design to My Designs.')
    } finally {
      setSaving(false)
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

  const isSaved = selectedVariation ? Boolean(savedIds[selectedVariation.id]) : false

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Generated Design Variations</h1>
        <p className="mt-1 text-sm text-ink/65">Select a preferred variation to save to My Designs or preview on a textile product</p>
      </div>

      {job.notice && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-gold/60 bg-beige/70 p-3.5 text-sm text-ink/85">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
          <span>{job.notice}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {msg && (
        <div role="status" className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}</span>
          <Button type="button" size="sm" variant="secondary" onClick={() => navigate('/designs')}>View My Designs</Button>
        </div>
      )}

      <div className="stagger-children grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" disabled={loading} onClick={handleGenerateMore}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Generating...' : 'Generate More'}
          </Button>
          <Button type="button" variant="gold" disabled={!selectedVariation || saving || isSaved} onClick={handleSaveSelected}>
            <Bookmark className="h-4 w-4" />
            {isSaved ? 'Saved to My Designs' : saving ? 'Saving...' : 'Save to My Designs'}
          </Button>
        </div>
        <Button type="button" disabled={!selectedVariation} onClick={() => navigate('/product')}>
          Next: Select Product <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
