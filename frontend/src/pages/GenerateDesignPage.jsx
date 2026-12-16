import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Plus, X, Upload, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import TextilePattern from '../components/common/TextilePattern'

const MOTIFS = ['Floral', 'Geometric', 'Paisley', 'Traditional', 'Abstract', 'Butta', 'Temple', 'Other']
const REGIONS = ['Telangana', 'Andhra Pradesh', 'Karnataka', 'West Bengal', 'Gujarat', 'Tamil Nadu', 'Odisha', 'Other']
const SYMMETRIES = ['Horizontal', 'Vertical', 'Radial', 'None']
const DENSITIES = ['Low', 'Medium', 'High']
const INSPIRATIONS = [
  { name: 'Ikat Diamond', type: 'diamond', bg: '#7A1F2B', accent: '#E8D6A0', alt: '#C6A15B' },
  { name: 'Emerald Butta', type: 'butta', bg: '#1B4D3E', accent: '#E9C46A', alt: '#FAF6EF' },
  { name: 'Temple Border', type: 'temple', bg: '#8A1C3A', accent: '#F2E8D5', alt: '#C6A15B' },
  { name: 'Royal Paisley', type: 'paisley', bg: '#4A1530', accent: '#E8D6A0', alt: '#C6A15B' },
]

export default function GenerateDesignPage() {
  const navigate = useNavigate()
  const { conditions, setConditions, setJob, setSelectedVariation } = useWorkflow()
  const [newColor, setNewColor] = useState('#1F2F5C')
  const [refName, setRefName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const updateField = (key, value) => setConditions(prev => ({ ...prev, [key]: value }))

  const addColor = () => {
    if (conditions.colors.length >= 6 || conditions.colors.includes(newColor)) return
    updateField('colors', [...conditions.colors, newColor])
  }

  const removeColor = hex => {
    if (conditions.colors.length <= 2) return
    updateField('colors', conditions.colors.filter(c => c !== hex))
  }

  const handleGenerate = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/api/generation/generate', {
        ...conditions,
        num_variations: 6,
        allow_procedural_preview: true,
      })
      setJob(data)
      setSelectedVariation(data.variations?.[0] || null)
      navigate('/variations')
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Design generation failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Generate Handloom Design</h1>
        <p className="mt-1 text-sm text-ink/65">Enter your design preferences to generate pattern variations</p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gen-motif" className="block text-sm font-medium text-ink">Motif</label>
                <select
                  id="gen-motif"
                  value={conditions.motif}
                  onChange={e => updateField('motif', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm focus:border-burgundy focus:outline-none"
                >
                  {MOTIFS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="gen-region" className="block text-sm font-medium text-ink">Region</label>
                <select
                  id="gen-region"
                  value={conditions.region}
                  onChange={e => updateField('region', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm focus:border-burgundy focus:outline-none"
                >
                  {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-ink">Color Palette</span>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                {conditions.colors.map(hex => (
                  <span key={hex} className="inline-flex items-center gap-1.5 rounded-full border border-beige bg-cream px-2.5 py-1 text-xs font-medium">
                    <span className="h-4 w-4 rounded-full border border-ink/10" style={{ backgroundColor: hex }} />
                    {hex}
                    {conditions.colors.length > 2 && (
                      <button type="button" onClick={() => removeColor(hex)} aria-label={`Remove ${hex}`} className="text-ink/50 hover:text-burgundy">
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
                <div className="flex items-center gap-1.5">
                  <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)} aria-label="Pick color" className="h-8 w-8 cursor-pointer rounded border border-beige" />
                  <Button type="button" variant="secondary" size="sm" onClick={addColor}>
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gen-symmetry" className="block text-sm font-medium text-ink">Symmetry</label>
                <select
                  id="gen-symmetry"
                  value={conditions.symmetry}
                  onChange={e => updateField('symmetry', e.target.value)}
                  className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm focus:border-burgundy focus:outline-none"
                >
                  {SYMMETRIES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="gen-density" className="block text-sm font-medium text-ink">Pattern Density</label>
                <div className="mt-2 flex gap-2">
                  {DENSITIES.map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => updateField('pattern_density', d)}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                        conditions.pattern_density === d
                          ? 'border-burgundy bg-burgundy text-cream'
                          : 'border-beige bg-cream/60 text-ink hover:border-gold'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="gen-ref" className="block text-sm font-medium text-ink">Optional Reference Image</label>
              <label htmlFor="gen-ref" className="mt-1 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gold/70 bg-cream/50 px-4 py-3 text-sm text-ink/70 hover:bg-beige/40">
                <Upload className="h-4 w-4 text-burgundy" />
                <span>{refName || 'Upload PNG, JPG or WebP reference image (optional)'}</span>
                <input
                  id="gen-ref"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={e => setRefName(e.target.files?.[0]?.name || '')}
                />
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" size="lg" disabled={loading}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {loading ? 'Generating Variations...' : 'Generate Design'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg text-burgundy">Example Inspirations</h2>
          <p className="mt-1 text-xs text-ink/60">Click to preview style ideas</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {INSPIRATIONS.map(item => (
              <div key={item.name} className="overflow-hidden rounded-xl border border-beige">
                <div className="h-24">
                  <TextilePattern type={item.type} bg={item.bg} accent={item.accent} alt={item.name} size={20} label={item.name} />
                </div>
                <p className="p-1.5 text-center text-[11px] font-medium text-burgundy">{item.name}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
