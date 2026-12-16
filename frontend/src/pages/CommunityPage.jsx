import { useEffect, useState } from 'react'
import { Heart, Search, Upload, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { useWorkflow } from '../context/WorkflowContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Spinner from '../components/common/Spinner'
import EmptyState from '../components/common/EmptyState'

const TABS = [
  { id: 'trending', label: 'Trending' },
  { id: 'latest', label: 'Latest' },
  { id: 'popular', label: 'Popular' },
  { id: 'challenges', label: 'Challenges' },
]

export default function CommunityPage() {
  const { selectedVariation } = useWorkflow()
  const [tab, setTab] = useState('trending')
  const [q, setQ] = useState('')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('handloom, saree')
  const [imageData, setImageData] = useState(selectedVariation?.image_url || '')

  const loadPosts = async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/api/community/posts', { params: { tab, q: q.trim() || undefined } })
      setPosts(data.posts || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load community feed.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPosts()
  }, [tab])

  const handleToggleLike = async post => {
    if (post.liked_by_me) {
      await api.delete(`/api/community/posts/${post.id}/like`)
    } else {
      await api.post(`/api/community/posts/${post.id}/like`)
    }
    loadPosts()
  }

  const handleFile = e => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImageData(String(reader.result))
    reader.readAsDataURL(file)
  }

  const handlePost = async e => {
    e.preventDefault()
    if (!title.trim() || !imageData) {
      setError('Please enter a title and choose an image to share.')
      return
    }
    await api.post('/api/community/posts', {
      title: title.trim(),
      caption: caption.trim(),
      image_data_url: imageData,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
    })
    setShowUpload(false)
    setTitle('')
    setCaption('')
    loadPosts()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Community &amp; Inspiration</h1>
          <p className="mt-1 text-sm text-ink/65">Explore designs shared by artisans and designers</p>
        </div>
        <Button type="button" onClick={() => setShowUpload(s => !s)}>
          <Upload className="h-4 w-4" /> Upload Design
        </Button>
      </div>

      {showUpload && (
        <Card className="p-5">
          <form onSubmit={handlePost} className="grid gap-4 sm:grid-cols-2">
            <input type="text" placeholder="Design title" value={title} onChange={e => setTitle(e.target.value)} className="rounded-xl border border-beige bg-cream/60 px-3 py-2 text-sm" />
            <input type="text" placeholder="Tags (comma-separated)" value={tags} onChange={e => setTags(e.target.value)} className="rounded-xl border border-beige bg-cream/60 px-3 py-2 text-sm" />
            <textarea placeholder="Caption or story behind the design..." value={caption} onChange={e => setCaption(e.target.value)} className="rounded-xl border border-beige bg-cream/60 px-3 py-2 text-sm sm:col-span-2" rows={2} />
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} className="text-xs" />
            <div className="flex justify-end">
              <Button type="submit">Share to Community</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                tab === t.id ? 'bg-burgundy text-cream' : 'bg-beige/70 text-ink hover:bg-beige'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={e => { e.preventDefault(); loadPosts() }} className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
          <input
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search designs or tags..."
            className="rounded-full border border-beige bg-white py-2 pl-9 pr-4 text-sm focus:border-burgundy focus:outline-none"
          />
        </form>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Spinner label="Loading community feed..." />
      ) : posts.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {posts.map(p => (
            <Card key={p.id} className="overflow-hidden">
              <div className="h-44 bg-beige">
                <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
              </div>
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-semibold text-burgundy">{p.title}</h3>
                  <button
                    type="button"
                    onClick={() => handleToggleLike(p)}
                    className="inline-flex items-center gap-1 rounded-full bg-cream px-2 py-0.5 text-xs font-medium text-burgundy hover:bg-beige"
                  >
                    <Heart className={`h-3.5 w-3.5 ${p.liked_by_me ? 'fill-burgundy' : ''}`} />
                    {p.likes_count || 0}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-ink/60">by {p.profiles?.full_name || 'Creator'}</p>
                {p.tags?.length ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.tags.slice(0, 3).map(t => (
                      <span key={t} className="rounded bg-beige/70 px-1.5 py-0.5 text-[10px] text-ink/70">#{t}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8">
          <EmptyState title="No community posts yet" description="Be the first to share a handloom design with the community!" />
        </Card>
      )}
    </div>
  )
}
