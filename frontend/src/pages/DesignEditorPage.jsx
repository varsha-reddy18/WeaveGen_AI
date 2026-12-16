import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RotateCcw, Save, SlidersHorizontal, CheckCircle2, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'

const SYMMETRIES = ['Horizontal', 'Vertical', 'Radial', 'None']
const DENSITIES = ['Low', 'Medium', 'High']
const MIRRORS = ['None', 'Horizontal', 'Vertical']

export default function DesignEditorPage() {
  const navigate = useNavigate()
  const { selectedVariation, setSelectedVariation, conditions, selectedProduct, selectedRegion } = useWorkflow()

  const originalUrl = selectedVariation?.image_url || null
  const [previewUrl, setPreviewUrl] = useState(originalUrl)
  const [colors, setColors] = useState(conditions.colors)
  const [symmetry, setSymmetry] = useState(conditions.symmetry)
  const [density, setDensity] = useState(conditions.pattern_density)
  const [mirror, setMirror] = useState('None')
  const [motifScale, setMotifScale] = useState(1.0)
  const [contrast, setContrast] = useState(1.0)
  const [brightness, setBrightness] = useState(1.0)
  const [title, setTitle] = useState(`${conditions.motif} ${selectedProduct}`)
  const [applying, setApplying] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const handleApply = async (regenerate = false) => {
    setError('')
    setMsg('')
    setApplying(true)
    try {
      const { data } = await api.post('/api/editor/apply-changes', {
        pattern_data_url: regenerate ? null : originalUrl,
        motif: conditions.motif,
        colors,
        symmetry,
        pattern_density: density,
        mirror,
        motif_scale: motifScale,
        contrast,
        brightness,
        regenerate_with_palette: regenerate,
      })
      setPreviewUrl(data.image_url)
      setSelectedVariation(prev => (prev ? { ...prev, image_url: data.image_url } : { id: 'edited-1', image_url: data.image_url, is_ai_generated: false }))
      setMsg('Edits applied (your original design is preserved separately).')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not apply changes.')
    } finally {
      setApplying(false)
    }
  }

  const handleReset = () => {
    setPreviewUrl(originalUrl)
    setColors(conditions.colors)
    setSymmetry(conditions.symmetry)
    setDensity(conditions.pattern_density)
    setMirror('None')
    setMotifScale(1.0)
    setContrast(1.0)
    setBrightness(1.0)
    setMsg('Reset to original design.')
  }

  const handleSave = async () => {
    setError('')
    setMsg('')
    setSaving(true)
    try {
      await api.post('/api/designs', {
        title: title.trim() || `${conditions.motif} ${selectedProduct}`,
        description: `Edited ${selectedRegion} design`,
        motif: conditions.motif,
        region: selectedRegion,
        product_type: selectedProduct,
        symmetry,
        pattern_density: density,
        color_palette: colors,
        image_data_url: previewUrl,
        is_ai_generated: Boolean(selectedVariation?.is_ai_generated),
      })
      setMsg('Design saved to My Designs!')
      setTimeout(() => navigate('/designs'), 700)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save design. Make sure Supabase SQL migrations have been run.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Design Editor</h1>
        <p className="mt-1 text-sm text-ink/65">Customize colors, symmetry, density, mirror, and motif scale non-destructively</p>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {msg && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="space-y-4 p-5 lg:col-span-1">
          <h2 className="flex items-center gap-2 font-display text-lg text-burgundy">
            <SlidersHorizontal className="h-4 w-4 text-gold" /> Controls
          </h2>

          <div>
            <label htmlFor="ed-title" className="block text-xs font-medium text-ink">Design Title</label>
            <input
              id="ed-title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-beige bg-cream/60 px-2.5 py-2 text-xs focus:border-burgundy focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Symmetry</span>
            <select value={symmetry} onChange={e => setSymmetry(e.target.value)} className="mt-1 w-full rounded-lg border border-beige bg-cream/60 px-2.5 py-2 text-xs">
              {SYMMETRIES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Mirror</span>
            <select value={mirror} onChange={e => setMirror(e.target.value)} className="mt-1 w-full rounded-lg border border-beige bg-cream/60 px-2.5 py-2 text-xs">
              {MIRRORS.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Pattern Density</span>
            <select value={density} onChange={e => setDensity(e.target.value)} className="mt-1 w-full rounded-lg border border-beige bg-cream/60 px-2.5 py-2 text-xs">
              {DENSITIES.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Motif Size ({motifScale.toFixed(1)}×)</span>
            <input type="range" min="0.6" max="2.0" step="0.1" value={motifScale} onChange={e => setMotifScale(Number(e.target.value))} className="mt-1 w-full accent-burgundy" />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Contrast ({contrast.toFixed(1)})</span>
            <input type="range" min="0.6" max="1.8" step="0.1" value={contrast} onChange={e => setContrast(Number(e.target.value))} className="mt-1 w-full accent-burgundy" />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Brightness ({brightness.toFixed(1)})</span>
            <input type="range" min="0.6" max="1.6" step="0.1" value={brightness} onChange={e => setBrightness(Number(e.target.value))} className="mt-1 w-full accent-burgundy" />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink">Palette Colors</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {colors.map((c, idx) => (
                <input
                  key={idx}
                  type="color"
                  value={c}
                  onChange={e => setColors(prev => prev.map((v, i) => (i === idx ? e.target.value : v)))}
                  className="h-7 w-7 cursor-pointer rounded border border-beige"
                />
              ))}
            </div>
            <Button type="button" variant="secondary" size="sm" className="mt-2 w-full" onClick={() => handleApply(true)} disabled={applying}>
              Recolor Preview
            </Button>
          </div>
        </Card>

        <Card className="flex min-h-[380px] flex-col items-center justify-center p-6 lg:col-span-3">
          {previewUrl ? (
            <img src={previewUrl} alt="Edited handloom design preview" className="max-h-[420px] rounded-2xl border border-beige object-contain shadow-soft" />
          ) : (
            <p className="text-sm text-ink/60">Click &quot;Apply Changes&quot; to render your design canvas.</p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button type="button" variant="secondary" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" /> Reset Design
            </Button>
            <Button type="button" variant="secondary" disabled={applying} onClick={() => handleApply(false)}>
              {applying ? 'Applying...' : 'Apply Changes'}
            </Button>
            <Button type="button" disabled={saving || !previewUrl} onClick={handleSave}>
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Design'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
