import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Plus, X, Upload, AlertCircle, Sliders } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import TextilePattern from '../components/common/TextilePattern'
import { REGION_PRESETS, buildSpecFromForm } from '../utils/composer'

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
  const {
    conditions,
    setConditions,
    setDesignSpec,
    setInitialDesignSpec,
    setBaseImageUrl,
    setSourceType,
    datasetSampleMeta,
    setDatasetSampleMeta,
    setJob,
    setSelectedVariation,
  } = useWorkflow()
  const [newColor, setNewColor] = useState('#1F2F5C')
  const [refName, setRefName] = useState('')
  const [refDataUrl, setRefDataUrl] = useState('')
  const [cganReady, setCganReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    api
      .get('/api/health')
      .then(({ data }) => {
        if (mounted) setCganReady(Boolean(data?.model_trained))
      })
      .catch(() => {
        if (mounted) setCganReady(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const updateField = (key, value) => setConditions(prev => ({ ...prev, [key]: value }))

  const handleRegionChange = regionValue => {
    const preset = REGION_PRESETS[regionValue]
    if (preset) {
      setConditions(prev => ({
        ...prev,
        region: regionValue,
        motif: preset.defaultMotif.charAt(0).toUpperCase() + preset.defaultMotif.slice(1),
        colors: preset.defaultPalette,
      }))
    } else {
      updateField('region', regionValue)
    }
  }

  const handleRefChange = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Reference image must be PNG, JPEG, or WebP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Reference image must be 5 MB or smaller.')
      return
    }
    setError('')
    setRefName(file.name)
    const reader = new FileReader()
    reader.onload = () => setRefDataUrl(typeof reader.result === 'string' ? reader.result : '')
    reader.readAsDataURL(file)
  }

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
    const activeEngine = conditions.engine === 'cgan' && cganReady ? 'cgan' : 'composer'

    // 1. User uploaded an image -> preview & refine that exact image
    if (refDataUrl) {
      const seed = 4217
      const spec = buildSpecFromForm({ ...conditions, engine: 'composer' }, seed)
      setBaseImageUrl(refDataUrl)
      setSourceType('uploaded')
      setDatasetSampleMeta(null)
      setDesignSpec(spec)
      setInitialDesignSpec(spec)
      setSelectedVariation({
        id: `uploaded-${Date.now()}`,
        image_url: refDataUrl,
        is_ai_generated: false,
        source: 'uploaded',
      })
      navigate('/preview')
      return
    }

    // 2. Experimental cGAN mode (only when trained checkpoint is available)
    if (activeEngine === 'cgan') {
      setLoading(true)
      try {
        const { data } = await api.post('/api/generation/generate', {
          ...conditions,
          num_variations: 1,
          allow_procedural_preview: false,
          reference_image: null,
        })
        const first = data.variations?.[0] || null
        const spec = buildSpecFromForm({ ...conditions, engine: 'cgan' }, first?.seed || 4217)
        setBaseImageUrl(null)
        setSourceType('cgan')
        setDatasetSampleMeta(null)
        setJob(data)
        setDesignSpec(spec)
        setInitialDesignSpec(spec)
        setSelectedVariation(first)
        navigate('/preview')
      } catch (err) {
        setError(err.response?.data?.detail || err.message || 'Experimental cGAN generation failed.')
      } finally {
        setLoading(false)
      }
      return
    }

    // 3. No uploaded image -> fetch a different image from the Neural-Loom dataset each time
    setLoading(true)
    try {
      const { data } = await api.get('/api/dataset/sample', {
        params: {
          region: conditions.region,
          exclude_id: datasetSampleMeta?.id || undefined,
        },
      })
      const palette =
        Array.isArray(data.dominant_colors) && data.dominant_colors.length >= 2
          ? data.dominant_colors
          : conditions.colors
      const spec = buildSpecFromForm({ ...conditions, colors: palette, engine: 'composer' }, 4217)
      setBaseImageUrl(data.image_url)
      setSourceType('dataset')
      setDatasetSampleMeta({
        id: data.id,
        filename: data.filename,
        source_folder: data.source_folder,
      })
      setDesignSpec(spec)
      setInitialDesignSpec(spec)
      setSelectedVariation({
        id: data.id,
        image_url: data.image_url,
        is_ai_generated: false,
        source: 'dataset',
      })
      navigate('/preview')
    } catch {
      // Graceful fallback to deterministic Pattern Composer if dataset files aren't on the server
      const seed = Math.floor(Math.random() * 900000) + 1000
      const spec = buildSpecFromForm({ ...conditions, engine: 'composer' }, seed)
      setBaseImageUrl(null)
      setSourceType('composer')
      setDatasetSampleMeta(null)
      setDesignSpec(spec)
      setInitialDesignSpec(spec)
      setSelectedVariation(null)
      navigate('/preview')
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
                <label htmlFor="gen-region" className="block text-sm font-medium text-ink">Region Style Preset</label>
                <select
                  id="gen-region"
                  value={conditions.region}
                  onChange={e => handleRegionChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm focus:border-burgundy focus:outline-none"
                >
                  {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <p className="mt-1 text-[11px] text-ink/60">
                  {REGION_PRESETS[conditions.region]?.description || 'Style preset inspired by regional handloom traditions.'}
                </p>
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
              <div className="mt-1 flex items-center gap-3">
                <label htmlFor="gen-ref" className="flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gold/70 bg-cream/50 px-4 py-3 text-sm text-ink/70 hover:bg-beige/40">
                  <Upload className="h-4 w-4 text-burgundy" />
                  <span>{refName || 'Upload PNG, JPG or WebP reference image (optional)'}</span>
                  <input
                    id="gen-ref"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleRefChange}
                  />
                </label>
                {refDataUrl && (
                  <div className="flex items-center gap-2 rounded-xl border border-beige bg-cream p-1.5">
                    <img src={refDataUrl} alt="Reference preview" className="h-10 w-10 rounded-lg object-cover" />
                    <button
                      type="button"
                      onClick={() => { setRefName(''); setRefDataUrl('') }}
                      aria-label="Remove reference image"
                      className="rounded-lg p-1 text-ink/55 hover:text-burgundy"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-gold/40 bg-cream/60 p-3 text-xs text-ink/75">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-burgundy">
                  <Sliders className="h-3.5 w-3.5" /> Engine
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('engine', 'composer')}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      (conditions.engine || 'composer') === 'composer'
                        ? 'border-burgundy bg-burgundy text-cream'
                        : 'border-beige bg-white text-ink'
                    }`}
                  >
                    Pattern Composer
                  </button>
                  {cganReady && (
                    <button
                      type="button"
                      onClick={() => updateField('engine', 'cgan')}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        conditions.engine === 'cgan'
                          ? 'border-burgundy bg-burgundy text-cream'
                          : 'border-beige bg-white text-ink'
                      }`}
                    >
                      Experimental cGAN
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5">
                {conditions.engine === 'cgan' && cganReady
                  ? 'Experimental cGAN generates a raw 64×64 neural texture with K-Means palette & symmetry post-processing.'
                  : 'Pattern Composer deterministically renders SVG handloom motifs, borders, and half-drop repeats from your Design Spec.'}
              </p>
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
