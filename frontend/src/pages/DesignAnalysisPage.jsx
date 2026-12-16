import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, AlertCircle, CheckCircle2, Download, FileText, Lightbulb } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Spinner from '../components/common/Spinner'
import TextilePattern from '../components/common/TextilePattern'

export default function DesignAnalysisPage() {
  const navigate = useNavigate()
  const { selectedVariation, selectedProduct, selectedRegion, conditions } = useWorkflow()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .post('/api/analysis/analyze', {
        pattern_data_url: selectedVariation?.image_url || null,
        target_colors: conditions.colors,
        motif: conditions.motif,
        region: selectedRegion,
        symmetry: conditions.symmetry,
        pattern_density: conditions.pattern_density,
      })
      .then(res => {
        if (active) setResult(res.data)
      })
      .catch(err => {
        if (active) setError(err.response?.data?.detail || 'Could not analyze design.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedVariation, selectedRegion, conditions])

  const handleDownloadSwatch = () => {
    if (!selectedVariation?.image_url) return
    const a = document.createElement('a')
    a.href = selectedVariation.image_url
    a.download = `weavegen-${conditions.motif.toLowerCase()}-swatch.png`
    a.click()
  }

  const densityPct = Math.min(100, Math.round((result?.pattern_density_score || 0) * 400))
  const simPct = Math.round((result?.similarity_score || 0) * 100)
  const hPct = Math.round((result?.horizontal_symmetry || 0) * 100)
  const vPct = Math.round((result?.vertical_symmetry || 0) * 100)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-burgundy">Design Analysis</h1>
          <p className="mt-1 text-sm text-ink/65">
            Computer-vision analysis of your design&apos;s K-Means palette, symmetry, density, and similarity.
          </p>
        </div>
        <Button type="button" onClick={() => navigate('/editor')}>
          Next: Design Editor <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Spinner label="Analyzing pattern pixels..." />
      ) : result ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Analyzed Design */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Analyzed Design</h2>
              <div className="mt-3 aspect-square overflow-hidden rounded-2xl border border-beige bg-cream">
                {selectedVariation?.image_url ? (
                  <img src={selectedVariation.image_url} alt="Analyzed handloom design" className="h-full w-full object-cover" />
                ) : (
                  <TextilePattern
                    type="diamond"
                    bg={conditions.colors[0] || '#681C2B'}
                    accent={conditions.colors[1] || '#C6A15B'}
                    alt={conditions.colors[2] || '#FAF6EF'}
                    size={26}
                    label={conditions.motif}
                  />
                )}
              </div>

              <div className="mt-4 rounded-xl bg-cream/80 p-3 text-xs">
                <p className="text-[11px] text-ink/55">Selected Design:</p>
                <p className="font-semibold text-burgundy">
                  {conditions.motif} {selectedProduct} ({selectedRegion})
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-beige pt-3 text-xs font-semibold text-burgundy">
              <button
                type="button"
                onClick={handleDownloadSwatch}
                disabled={!selectedVariation?.image_url}
                className="inline-flex items-center gap-1.5 hover:underline disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" /> Download Design Swatch
              </button>
              <button
                type="button"
                onClick={() => navigate('/production')}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <FileText className="h-3.5 w-3.5" /> View Technical Draft
              </button>
            </div>
          </Card>

          {/* Right: Analysis Results & AI Insights */}
          <div className="space-y-5 lg:col-span-7">
            <Card className="space-y-5 p-6">
              <h2 className="font-display text-lg font-bold text-ink">Analysis Results</h2>

              {/* Symmetry Row */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-ink">
                    <span>Horizontal ({hPct}%)</span>
                    <span>Vertical ({vPct}%)</span>
                  </div>
                  <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-beige">
                    <div className="bg-burgundy" style={{ width: `${Math.max(10, Math.round((hPct / Math.max(1, hPct + vPct)) * 100))}%` }} />
                    <div className="bg-gold" style={{ width: `${Math.max(10, Math.round((vPct / Math.max(1, hPct + vPct)) * 100))}%` }} />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-ink">Symmetry</p>
                  <div className="mt-1.5 flex items-center gap-2 rounded-xl bg-cream/80 px-3 py-2 text-xs font-medium text-ink">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>{result.symmetry_label} Symmetry (Radial {Math.round((result.radial_symmetry || 0) * 100)}%)</span>
                  </div>
                </div>
              </div>

              {/* Color Analysis Row */}
              <div className="border-t border-beige pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink">Color Analysis</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" /> RGB Distance: {result.color_distance}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  {result.dominant_colors.map(c => (
                    <div key={c.hex} className="flex items-center gap-2 text-xs">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-beige text-[10px] font-bold text-white shadow-sm"
                        style={{ backgroundColor: c.hex, textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}
                      >
                        {Math.round(c.percentage)}%
                      </span>
                      <div>
                        <p className="font-semibold text-ink">{c.hex}</p>
                        <p className="text-[10px] text-ink/55">RGB({c.rgb.join(',')})</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Density & Similarity Row */}
              <div className="grid gap-5 border-t border-beige pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold text-ink">Pattern Density</p>
                  <p className="mt-0.5 text-xs text-ink/75">
                    {result.density_label} ({Math.round(result.pattern_density_score * 1000) / 10}% edges)
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-beige">
                    <div className="h-full rounded-full bg-burgundy" style={{ width: `${densityPct}%` }} />
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] text-ink/50">
                    <span>Low</span><span>Medium</span><span>High</span>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-ink">Similarity Score</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-burgundy text-xs font-bold text-burgundy">
                      {simPct}%
                    </div>
                    <p className="text-[11px] leading-snug text-ink/70">{result.similarity_method}</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="space-y-3 p-6">
              <h2 className="font-display text-lg font-bold text-ink">AI Insights &amp; Recommendations</h2>
              <div className="flex items-start gap-2 rounded-xl bg-beige/60 p-3 text-xs font-medium text-burgundy">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{result.traditional_style_note}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ink/80">
                {result.insights.map(line => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between pt-1">
        <Button type="button" variant="secondary" onClick={() => navigate('/visualize')}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>
    </div>
  )
}
