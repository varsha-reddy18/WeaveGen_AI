import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, ArrowLeft, ArrowRight, AlertCircle, ZoomIn, Maximize2, X } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Spinner from '../components/common/Spinner'
import heroLoomImg from '../assets/hero-loom.jpg'
import kurtaImg from '../assets/products/kurta.jpg'
import lehengaImg from '../assets/products/lehenga.jpg'
import fabricImg from '../assets/products/fabric.jpg'
import stoleImg from '../assets/products/stole.jpg'

const VIEWS = [
  { id: 'Full View', label: 'Full View' },
  { id: 'Close-up View', label: 'Close-up / Pleats' },
  { id: 'Border View', label: 'Border View' },
  { id: 'Pallu View', label: 'Pallu View' },
  { id: 'Body View', label: 'Body View' },
]

const PRODUCT_THUMBS = {
  Saree: heroLoomImg,
  Other: kurtaImg,
  Lehenga: lehengaImg,
  'Fabric (Meter)': fabricImg,
  Stole: stoleImg,
  Dupatta: heroLoomImg,
}

export default function ProductVisualizationPage() {
  const navigate = useNavigate()
  const { selectedVariation, selectedProduct, selectedRegion, conditions } = useWorkflow()
  const [view, setView] = useState('Full View')
  const [imageUrl, setImageUrl] = useState('')
  const [zoom, setZoom] = useState(1.0)
  const [silkFinish, setSilkFinish] = useState(true)
  const [studioLight, setStudioLight] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .post('/api/visualization/render', {
        pattern_data_url: selectedVariation?.image_url || null,
        motif: conditions.motif,
        colors: conditions.colors,
        symmetry: conditions.symmetry,
        pattern_density: conditions.pattern_density,
        product_type: selectedProduct,
        region: selectedRegion,
        view,
      })
      .then(res => {
        if (active) setImageUrl(res.data.image_url)
      })
      .catch(err => {
        if (active) setError(err.response?.data?.detail || 'Could not render visualization.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedVariation, selectedProduct, selectedRegion, conditions, view])

  const handleDownload = () => {
    if (!imageUrl) return
    const a = document.createElement('a')
    a.href = imageUrl
    a.download = `weavegen-${selectedProduct.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${view.toLowerCase().replace(/\s+/g, '-')}.png`
    a.click()
  }

  const productThumb = PRODUCT_THUMBS[selectedProduct] || heroLoomImg
  const filterStyle = {
    transform: `scale(${zoom})`,
    filter: `${studioLight ? 'brightness(1.04)' : 'brightness(0.95)'} ${silkFinish ? 'contrast(1.05) saturate(1.08)' : ''}`,
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-burgundy">Product Visualization</h1>
          <p className="mt-1 text-sm text-ink/65">
            See how your generated design looks on the selected product across Body, Border, and Pallu views.
          </p>
        </div>
        <p className="text-xs font-medium text-ink/60">
          Step 1: Product Selection • Step 2: Region Mapping • <strong className="text-burgundy">Step 3: Visualization</strong>
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Views & Controls */}
        <Card className="space-y-5 p-4 lg:col-span-3">
          <div>
            <h2 className="font-display text-base font-bold text-ink">Views &amp; Controls</h2>
            <div className="mt-3 space-y-2">
              {VIEWS.map(v => {
                const active = view === v.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setView(v.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left text-xs font-semibold transition ${
                      active ? 'border-burgundy bg-beige/50 text-burgundy' : 'border-beige bg-white text-ink hover:border-gold'
                    }`}
                  >
                    <img src={productThumb} alt="" className="h-10 w-10 rounded-lg object-cover" />
                    <span>{v.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-beige pt-4 text-xs">
            <label className="flex items-center justify-between">
              <span className="font-medium text-ink">Fabric Drape: Silk-Cotton</span>
              <input type="checkbox" checked={silkFinish} onChange={e => setSilkFinish(e.target.checked)} className="h-4 w-4 accent-burgundy" />
            </label>
            <label className="flex items-center justify-between">
              <span className="font-medium text-ink">Lighting: Studio</span>
              <input type="checkbox" checked={studioLight} onChange={e => setStudioLight(e.target.checked)} className="h-4 w-4 accent-burgundy" />
            </label>
            <div>
              <div className="flex justify-between font-medium text-ink">
                <span>Zoom level</span>
                <span>{zoom.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min="1"
                max="2"
                step="0.1"
                value={zoom}
                onChange={e => setZoom(Number(e.target.value))}
                className="mt-1.5 w-full accent-burgundy"
              />
            </div>
          </div>
        </Card>

        {/* Center: Interactive Draping Preview */}
        <Card className="flex flex-col justify-between p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2 pb-3">
            <h2 className="font-display text-base font-bold text-ink">Interactive Draping Preview</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setZoom(z => (z >= 1.6 ? 1.0 : Number((z + 0.3).toFixed(1))))}
                className="inline-flex items-center gap-1 rounded-lg border border-beige bg-cream px-2.5 py-1 text-xs font-medium text-ink hover:border-burgundy"
              >
                <ZoomIn className="h-3.5 w-3.5" /> Zoom
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-beige bg-cream px-2.5 py-1 text-xs font-medium text-ink hover:border-burgundy"
              >
                <Maximize2 className="h-3.5 w-3.5" /> Full Screen
              </button>
            </div>
          </div>

          <div className="flex min-h-[380px] flex-1 items-center justify-center overflow-hidden rounded-2xl border border-beige bg-cream/70 p-4">
            {loading ? (
              <Spinner label={`Rendering ${view}...`} />
            ) : imageUrl ? (
              <img
                src={imageUrl}
                alt={`${selectedProduct} - ${view}`}
                style={filterStyle}
                className="max-h-[430px] w-full rounded-xl object-contain transition-transform duration-200"
              />
            ) : null}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Button type="button" onClick={handleDownload} disabled={!imageUrl}>
              <Download className="h-4 w-4" /> Download Image
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/editor')}>
              Open in Design Editor
            </Button>
          </div>
        </Card>

        {/* Right: Product Details & Specifications */}
        <Card className="flex flex-col justify-between p-5 lg:col-span-3">
          <div className="space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-ink">Product Details &amp; Specifications</h2>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-cream/80 p-3">
              <div>
                <p className="text-[11px] text-ink/55">Product Type</p>
                <p className="font-semibold text-burgundy">{selectedProduct}</p>
              </div>
              <img src={productThumb} alt={selectedProduct} className="h-12 w-12 rounded-lg border border-beige object-cover" />
            </div>

            <div>
              <p className="text-[11px] text-ink/55">Region / Style</p>
              <p className="font-semibold text-burgundy">{selectedRegion}</p>
            </div>
            <div>
              <p className="text-[11px] text-ink/55">Motif</p>
              <p className="font-semibold text-burgundy">{conditions.motif}</p>
            </div>
            <div>
              <p className="text-[11px] text-ink/55">Colors</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {conditions.colors.map(hex => (
                  <span key={hex} className="h-5 w-5 rounded-full border border-beige" style={{ backgroundColor: hex }} title={hex} />
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-beige pt-3 text-[11px] text-ink/75">
              <p className="font-semibold text-ink">Design Application Details</p>
              <p><strong>Border:</strong> Contrast {conditions.motif} zari border</p>
              <p><strong>Body:</strong> {conditions.pattern_density}-density {conditions.symmetry.toLowerCase()} repeat</p>
              <p><strong>Pallu:</strong> Enhanced motif &amp; border framing</p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <Button type="button" className="w-full" onClick={() => navigate('/analysis')}>
              Next: Design Analysis <ArrowRight className="h-4 w-4" />
            </Button>
            <Button type="button" variant="secondary" className="w-full" onClick={() => navigate('/region')}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </div>
        </Card>
      </div>

      {fullscreen && imageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-burgundy-dark/80 p-6" role="dialog" aria-modal="true">
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close full screen"
            className="absolute right-6 top-6 rounded-full bg-white p-2 text-burgundy shadow"
          >
            <X className="h-5 w-5" />
          </button>
          <img src={imageUrl} alt={`${selectedProduct} full screen`} className="max-h-[90vh] max-w-full rounded-2xl bg-cream object-contain p-2" />
        </div>
      )}
    </div>
  )
}
