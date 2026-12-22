import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Droplet,
  Flower2,
  Grid3X3,
  Lightbulb,
  MapPin,
  Palette,
  PenTool,
  Plus,
  RefreshCw,
  RotateCcw,
  Sliders,
  Split,
  X,
  ZoomIn,
  ZoomOut,
  AlertCircle,
} from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import {
  DENSITIES,
  MOTIFS,
  REGION_PRESETS,
  SYMMETRIES,
  buildSpecFromForm,
  evaluateContrast,
  renderComposerDataUrl,
  renderComposerToCanvas,
  renderImageRefinementDataUrl,
  renderImageRefinementToCanvas,
} from '../utils/composer'

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

export default function DesignPreviewPage() {
  const navigate = useNavigate()
  const {
    conditions,
    designSpec,
    setDesignSpec,
    initialDesignSpec,
    setInitialDesignSpec,
    baseImageUrl,
    setBaseImageUrl,
    sourceType,
    setSourceType,
    datasetSampleMeta,
    setDatasetSampleMeta,
    selectedVariation,
    setSelectedVariation,
  } = useWorkflow()

  const activeSpec = useMemo(
    () => designSpec || buildSpecFromForm(conditions, 4217),
    [designSpec, conditions]
  )

  const [spec, setSpec] = useState(activeSpec)
  const [zoom, setZoom] = useState(100)
  const [newPaletteColor, setNewPaletteColor] = useState('#1B4D3E')
  const [loadedImg, setLoadedImg] = useState(null)
  const [regenerating, setRegenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [error, setError] = useState('')
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!baseImageUrl) {
      setLoadedImg(null)
      return undefined
    }
    let active = true
    const img = new Image()
    img.onload = () => {
      if (active) setLoadedImg(img)
    }
    img.onerror = () => {
      if (active) setLoadedImg(null)
    }
    img.src = baseImageUrl
    return () => {
      active = false
    }
  }, [baseImageUrl])

  useEffect(() => {
    if (!designSpec) {
      setDesignSpec(activeSpec)
      if (!initialDesignSpec) setInitialDesignSpec(activeSpec)
    }
  }, [designSpec, activeSpec, initialDesignSpec, setDesignSpec, setInitialDesignSpec])

  useEffect(() => {
    setSpec(activeSpec)
  }, [activeSpec])

  // Debounced live Canvas re-render when spec or base image changes
  useEffect(() => {
    if (spec.engine === 'cgan' && !baseImageUrl) return undefined
    const timer = setTimeout(() => {
      if (canvasRef.current) {
        try {
          if (baseImageUrl && loadedImg) {
            renderImageRefinementToCanvas(canvasRef.current, loadedImg, spec, 640)
          } else {
            renderComposerToCanvas(canvasRef.current, spec, 640)
          }
        } catch (err) {
          setError(err.message || 'Could not render design preview.')
        }
      }
      setDesignSpec(spec)
    }, 100)
    return () => clearTimeout(timer)
  }, [spec, baseImageUrl, loadedImg, setDesignSpec])

  const contrast = useMemo(
    () => evaluateContrast(spec.motifColor, spec.backgroundColor, spec.palette),
    [spec.motifColor, spec.backgroundColor, spec.palette]
  )

  const updateSpec = patch => {
    setSaveMessage('')
    setError('')
    setSpec(prev => ({ ...prev, ...patch }))
  }

  const addPaletteColor = () => {
    const hex = newPaletteColor.toUpperCase()
    if (spec.palette.length >= 6 || spec.palette.includes(hex)) return
    updateSpec({ palette: [...spec.palette, hex] })
  }

  const removePaletteColor = hex => {
    if (spec.palette.length <= 2) return
    updateSpec({ palette: spec.palette.filter(c => c !== hex) })
  }

  const handleRegenerate = async () => {
    if (sourceType === 'dataset' && baseImageUrl) {
      setRegenerating(true)
      setError('')
      setSaveMessage('')
      try {
        const { data } = await api.get('/api/dataset/sample', {
          params: {
            region: spec.region,
            exclude_id: datasetSampleMeta?.id || undefined,
          },
        })
        const palette =
          Array.isArray(data.dominant_colors) && data.dominant_colors.length >= 2
            ? data.dominant_colors
            : spec.palette
        setBaseImageUrl(data.image_url)
        setDatasetSampleMeta({
          id: data.id,
          filename: data.filename,
          source_folder: data.source_folder,
        })
        setSpec(prev => ({
          ...prev,
          palette,
          backgroundColor: palette[0] || prev.backgroundColor,
          motifColor: palette[1] || prev.motifColor,
          seed: 4217,
        }))
      } catch {
        setError('Could not load another dataset image.')
      } finally {
        setRegenerating(false)
      }
      return
    }
    const nextSeed = Math.floor(Math.random() * 900000) + 1000
    updateSpec({ seed: nextSeed })
  }

  const handleReset = () => {
    if (initialDesignSpec) {
      setSpec(initialDesignSpec)
      setDesignSpec(initialDesignSpec)
    }
  }

  const getRenderedImageUrl = (exportSize = 640) => {
    if (baseImageUrl && loadedImg) {
      return renderImageRefinementDataUrl(loadedImg, spec, exportSize)
    }
    if (spec.engine === 'cgan' && selectedVariation?.image_url) {
      return selectedVariation.image_url
    }
    return renderComposerDataUrl(spec, exportSize)
  }

  const syncWorkflowState = () => {
    const imageUrl = getRenderedImageUrl(640)
    const variationObj = {
      id: selectedVariation?.id || `composer-${spec.seed}`,
      variation_index: 1,
      image_url: imageUrl,
      is_ai_generated: spec.engine === 'cgan',
      source: spec.engine,
      conditions: {
        motif: cap(spec.motif),
        region: spec.region,
        colors: spec.palette,
        symmetry: cap(spec.symmetry),
        pattern_density: cap(spec.density),
      },
      spec,
    }
    setDesignSpec(spec)
    setSelectedVariation(variationObj)
    return variationObj
  }

  const handleCustomize = () => {
    syncWorkflowState()
    navigate('/editor')
  }

  const handleContinue = () => {
    syncWorkflowState()
    navigate('/product')
  }

  const handleSaveDesign = async () => {
    setSaving(true)
    setError('')
    setSaveMessage('')
    try {
      const png1024 = getRenderedImageUrl(1024)
      await api.post('/api/designs', {
        title: `${spec.region} ${cap(spec.motif)} Pattern`,
        description:
          REGION_PRESETS[spec.region]?.description ||
          `Handloom pattern created with ${spec.engine === 'cgan' ? 'Experimental cGAN' : 'Pattern Composer'}.`,
        motif: cap(spec.motif),
        region: spec.region,
        product_type: 'Saree',
        symmetry: cap(spec.symmetry),
        pattern_density: cap(spec.density),
        color_palette: spec.palette,
        image_data_url: png1024,
        is_ai_generated: spec.engine === 'cgan',
        engine: spec.engine,
        metadata: {
          engine: spec.engine,
          spec,
        },
      })
      syncWorkflowState()
      setSaveMessage('Saved 1024px PNG & design spec to My Designs.')
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Could not save design.')
    } finally {
      setSaving(false)
    }
  }

  const isCgan = spec.engine === 'cgan'

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-ink/60">
          <Link to="/generate" className="hover:text-burgundy">Generate Design</Link>
          <span>/</span>
          <span className="font-medium text-burgundy">Design Preview &amp; Refinement</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl text-burgundy">Design Preview &amp; Refinement</h1>
            <p className="mt-0.5 text-sm text-ink/65">
              Refine your handloom pattern live before saving or previewing on a textile product.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-cream px-3 py-1 text-xs font-semibold text-burgundy">
            {sourceType === 'uploaded' && baseImageUrl
              ? 'Uploaded Image'
              : sourceType === 'dataset' && baseImageUrl
              ? `Dataset Sample${datasetSampleMeta?.filename ? ` (${datasetSampleMeta.filename})` : ''}`
              : isCgan
              ? 'Experimental cGAN'
              : 'Pattern Composer'}
          </span>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {saveMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            {saveMessage}
          </span>
          <Button size="sm" variant="secondary" onClick={() => navigate('/designs')}>
            View in My Designs
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Preview Canvas + Design Parameters Used */}
        <div className="space-y-4 lg:col-span-7">
          <Card className="overflow-hidden border-beige">
            <div className="flex items-center justify-between bg-burgundy px-4 py-2.5 text-cream">
              <span className="text-sm font-semibold">
                {isCgan ? 'Experimental cGAN Preview' : 'Pattern Composer Preview'}
              </span>
              <div className="flex items-center gap-1.5 rounded-full bg-burgundy-dark/60 px-2.5 py-1 text-xs">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom(z => Math.max(50, z - 25))}
                  className="rounded p-0.5 hover:bg-white/10"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[3rem] text-center font-medium">{zoom}%</span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom(z => Math.min(200, z + 25))}
                  className="rounded p-0.5 hover:bg-white/10"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex min-h-[360px] items-center justify-center overflow-auto bg-cream/60 p-4">
              {isCgan && selectedVariation?.image_url ? (
                <img
                  src={selectedVariation.image_url}
                  alt="Experimental cGAN output"
                  style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
                  className="max-h-[420px] rounded-xl border border-beige object-contain shadow-sm transition-transform"
                />
              ) : (
                <canvas
                  ref={canvasRef}
                  aria-label="Pattern Composer preview canvas"
                  style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
                  className="max-h-[420px] w-full max-w-[420px] rounded-xl border border-beige shadow-sm transition-transform"
                />
              )}
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-burgundy">Design Parameters Used</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
              <div className="flex items-center gap-2">
                <Flower2 className="h-4 w-4 text-burgundy" />
                <div>
                  <p className="text-ink/55">Motif</p>
                  <p className="font-semibold capitalize text-ink">{spec.motif}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-burgundy" />
                <div>
                  <p className="text-ink/55">Region Preset</p>
                  <p className="font-semibold text-ink">{spec.region}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-burgundy" />
                <div>
                  <p className="text-ink/55">Colors</p>
                  <div className="mt-0.5 flex gap-1">
                    {spec.palette.slice(0, 4).map(c => (
                      <span key={c} className="h-3 w-3 rounded-full border border-ink/15" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Split className="h-4 w-4 text-burgundy" />
                <div>
                  <p className="text-ink/55">Symmetry</p>
                  <p className="font-semibold capitalize text-ink">{spec.symmetry}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Grid3X3 className="h-4 w-4 text-burgundy" />
                <div>
                  <p className="text-ink/55">Density</p>
                  <p className="font-semibold capitalize text-ink">{spec.density}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT: Design Refinement Controls */}
        <Card className="overflow-hidden border-beige lg:col-span-5">
          <div className="flex items-center gap-2 bg-burgundy px-4 py-2.5 text-cream">
            <Sliders className="h-4 w-4 text-gold" />
            <span className="text-sm font-semibold">Design Refinement</span>
          </div>

          <div className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-ink">
                  <label htmlFor="ref-motif-size">Motif Size</label>
                  <span className="rounded border border-beige bg-cream px-2 py-0.5 font-semibold text-burgundy">
                    {spec.motifSize}%
                  </span>
                </div>
                <input
                  id="ref-motif-size"
                  type="range"
                  min={30}
                  max={100}
                  value={spec.motifSize}
                  disabled={isCgan}
                  onChange={e => updateSpec({ motifSize: Number(e.target.value) })}
                  className="mt-2 w-full accent-burgundy"
                />
              </div>

              <div>
                <label htmlFor="ref-density" className="block text-xs font-medium text-ink">Pattern Density</label>
                <select
                  id="ref-density"
                  value={spec.density}
                  disabled={isCgan}
                  onChange={e => updateSpec({ density: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2 text-xs font-medium focus:border-burgundy focus:outline-none"
                >
                  {DENSITIES.map(d => (
                    <option key={d} value={d}>{cap(d)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ref-symmetry" className="block text-xs font-medium text-ink">Symmetry</label>
                <select
                  id="ref-symmetry"
                  value={spec.symmetry}
                  disabled={isCgan}
                  onChange={e => updateSpec({ symmetry: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2 text-xs font-medium focus:border-burgundy focus:outline-none"
                >
                  {SYMMETRIES.map(s => (
                    <option key={s} value={s}>{cap(s)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ref-motif" className="block text-xs font-medium text-ink">Motif Shape</label>
                <select
                  id="ref-motif"
                  value={spec.motif}
                  disabled={isCgan}
                  onChange={e => updateSpec({ motif: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2 text-xs font-medium focus:border-burgundy focus:outline-none"
                >
                  {MOTIFS.map(m => (
                    <option key={m} value={m}>{cap(m)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ref-bg-color" className="flex items-center gap-1.5 text-xs font-medium text-ink">
                  <Droplet className="h-3.5 w-3.5 text-burgundy" /> Background Color
                </label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-beige bg-cream/60 px-2.5 py-1.5">
                  <input
                    id="ref-bg-color"
                    type="color"
                    value={spec.backgroundColor}
                    disabled={isCgan}
                    onChange={e => updateSpec({ backgroundColor: e.target.value.toUpperCase() })}
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-ink">{spec.backgroundColor}</span>
                </div>
              </div>

              <div>
                <label htmlFor="ref-motif-color" className="flex items-center gap-1.5 text-xs font-medium text-ink">
                  <Palette className="h-3.5 w-3.5 text-burgundy" /> Motif Color
                </label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-beige bg-cream/60 px-2.5 py-1.5">
                  <input
                    id="ref-motif-color"
                    type="color"
                    value={spec.motifColor}
                    disabled={isCgan}
                    onChange={e => updateSpec({ motifColor: e.target.value.toUpperCase() })}
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-ink">{spec.motifColor}</span>
                </div>
              </div>
            </div>

            {/* Color Palette & Swatches */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink">Color Palette Preview</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label="Add palette color"
                    value={newPaletteColor}
                    onChange={e => setNewPaletteColor(e.target.value)}
                    className="h-6 w-6 cursor-pointer rounded border border-beige"
                  />
                  <Button type="button" size="sm" variant="secondary" onClick={addPaletteColor} disabled={isCgan}>
                    <Plus className="h-3 w-3" /> Add
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {spec.palette.map(hex => (
                  <span key={hex} className="inline-flex items-center gap-1 rounded-full border border-beige bg-cream px-2 py-1 text-[11px]">
                    <span className="h-4 w-4 rounded-full border border-ink/15" style={{ backgroundColor: hex }} />
                    {hex}
                    {spec.palette.length > 2 && !isCgan && (
                      <button
                        type="button"
                        aria-label={`Remove ${hex}`}
                        onClick={() => removePaletteColor(hex)}
                        className="text-ink/50 hover:text-burgundy"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* WCAG Contrast Suggestion Box */}
            <div
              className={`rounded-xl border p-3 text-xs ${
                contrast.isGood
                  ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-2">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                <div className="flex-1">
                  <p className="font-semibold text-burgundy">Contrast Check ({contrast.ratio}:1)</p>
                  <p className="mt-0.5">{contrast.message}</p>
                  {!contrast.isGood && contrast.applyPatch && !isCgan && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="mt-2"
                      onClick={() => updateSpec(contrast.applyPatch)}
                    >
                      {contrast.suggestionLabel || 'Apply'}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div>
              <p className="text-xs font-medium text-ink">Quick Actions</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={handleRegenerate} disabled={isCgan || regenerating}>
                  <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} /> {regenerating ? 'Loading...' : 'Regenerate'}
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={handleReset} disabled={isCgan || !initialDesignSpec}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={handleCustomize}>
                  <PenTool className="h-3.5 w-3.5" /> Customize
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-beige pt-4">
        <Button type="button" variant="secondary" onClick={() => navigate('/generate')}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={handleSaveDesign} disabled={saving}>
            <Bookmark className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Design'}
          </Button>
          <Button type="button" onClick={handleContinue}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
