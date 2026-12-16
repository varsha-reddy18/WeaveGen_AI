import { useEffect, useState } from 'react'
import { Heart, Trash2, Download, Plus, Search, FolderPlus, AlertCircle } from 'lucide-react'
import api from '../services/api'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Spinner from '../components/common/Spinner'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'

const TABS = ['All Designs', 'Favourites', 'Recent', 'Collections']

export default function MyDesignsPage() {
  const [tab, setTab] = useState('All Designs')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [collections, setCollections] = useState([])
  const [newCollection, setNewCollection] = useState('')
  const [showCollForm, setShowCollForm] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [designsRes, collRes] = await Promise.all([
        api.get('/api/designs', {
          params: {
            search: search.trim() || undefined,
            favourites_only: tab === 'Favourites',
          },
        }),
        api.get('/api/designs/collections/all'),
      ])
      setItems(designsRes.data.items || [])
      setCollections(collRes.data.collections || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load your design library.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [tab])

  const toggleFav = async d => {
    if (d.is_favourite) {
      await api.delete(`/api/designs/${d.id}/favourite`)
    } else {
      await api.post(`/api/designs/${d.id}/favourite`)
    }
    loadData()
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await api.delete(`/api/designs/${deleteId}`)
    setDeleteId(null)
    loadData()
  }

  const handleCreateCollection = async e => {
    e.preventDefault()
    if (!newCollection.trim()) return
    await api.post('/api/designs/collections', { name: newCollection.trim() })
    setNewCollection('')
    setShowCollForm(false)
    loadData()
  }

  const handleDownload = d => {
    if (!d.image_url) return
    const a = document.createElement('a')
    a.href = d.image_url
    a.download = `${(d.title || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
    a.click()
  }

  const displayed = tab === 'Recent' ? items.slice(0, 6) : items

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-burgundy">My Designs</h1>
          <p className="mt-1 text-sm text-ink/65">View, manage, favourite, and organize your saved handloom designs</p>
        </div>
        <Button type="button" onClick={() => setShowCollForm(s => !s)}>
          <Plus className="h-4 w-4" /> New Collection
        </Button>
      </div>

      {showCollForm && (
        <Card className="p-4">
          <form onSubmit={handleCreateCollection} className="flex flex-wrap gap-3">
            <input
              type="text"
              value={newCollection}
              onChange={e => setNewCollection(e.target.value)}
              placeholder="Collection name (e.g. Festive Sarees)"
              className="flex-1 rounded-xl border border-beige bg-cream/60 px-3 py-2 text-sm focus:border-burgundy focus:outline-none"
            />
            <Button type="submit"><FolderPlus className="h-4 w-4" /> Create</Button>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                tab === t ? 'bg-burgundy text-cream' : 'bg-beige/70 text-ink hover:bg-beige'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={e => { e.preventDefault(); loadData() }} className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search designs..."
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
        <Spinner label="Loading your designs..." />
      ) : tab === 'Collections' ? (
        collections.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map(c => (
              <Card key={c.id} className="p-5">
                <h2 className="font-display text-lg text-burgundy">{c.name}</h2>
                <p className="mt-1 text-xs text-ink/65">{c.description || 'Personal design collection'}</p>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8">
            <EmptyState title="No collections yet" description="Create a collection to group your favourite handloom designs." />
          </Card>
        )
      ) : displayed.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {displayed.map(d => (
            <Card key={d.id} className="overflow-hidden">
              <div className="relative h-40 bg-beige">
                {d.image_url ? <img src={d.image_url} alt={d.title} className="h-full w-full object-cover" /> : null}
                <button
                  type="button"
                  onClick={() => toggleFav(d)}
                  aria-label="Toggle favourite"
                  className="absolute right-2.5 top-2.5 rounded-full bg-white/90 p-1.5 text-burgundy shadow"
                >
                  <Heart className={`h-4 w-4 ${d.is_favourite ? 'fill-burgundy' : ''}`} />
                </button>
              </div>
              <div className="p-3.5">
                <h3 className="truncate font-semibold text-burgundy">{d.title}</h3>
                <p className="text-xs text-ink/60">{d.product_type} • {d.region}</p>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button type="button" onClick={() => handleDownload(d)} aria-label="Download" className="rounded-lg p-1.5 text-ink/70 hover:bg-beige hover:text-burgundy">
                    <Download className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setDeleteId(d.id)} aria-label="Delete" className="rounded-lg p-1.5 text-ink/70 hover:bg-red-50 hover:text-red-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8">
          <EmptyState
            title="No designs found"
            description="Generate and save a design to build your personal handloom library."
            action={<Button to="/generate">Generate Design</Button>}
          />
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Design?"
        message="This will permanently remove this design from your library."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
