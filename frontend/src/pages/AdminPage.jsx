import { useEffect, useState } from 'react'
import { ShieldCheck, Database, Eye, EyeOff } from 'lucide-react'
import api from '../services/api'
import Card from '../components/common/Card'
import Button from '../components/common/Button'

export default function AdminPage() {
  const [inventory, setInventory] = useState(null)
  const [posts, setPosts] = useState([])

  const loadAll = () => {
    api.get('/api/dataset/inventory').then(r => setInventory(r.data)).catch(() => {})
    api.get('/api/community/posts', { params: { tab: 'latest' } }).then(r => setPosts(r.data.posts || [])).catch(() => {})
  }

  useEffect(() => {
    loadAll()
  }, [])

  const moderate = async (postId, visibility) => {
    await api.post(`/api/community/posts/${postId}/moderate`, { visibility })
    loadAll()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl text-burgundy">
          <ShieldCheck className="h-7 w-7 text-gold" /> Admin Console
        </h1>
        <p className="mt-1 text-sm text-ink/65">Dataset inventory review and community moderation</p>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-xl text-burgundy">
          <Database className="h-5 w-5 text-gold" /> Neural-Loom Dataset Inventory
        </h2>
        {inventory ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
            <div className="rounded-xl bg-cream p-3"><span className="text-xs text-ink/60">Total Manifest</span><p className="font-display text-2xl text-burgundy">{inventory.total}</p></div>
            <div className="rounded-xl bg-cream p-3"><span className="text-xs text-ink/60">Verified Labels</span><p className="font-display text-2xl text-burgundy">{inventory.verified}</p></div>
            {Object.entries(inventory.folders || {}).map(([name, count]) => (
              <div key={name} className="rounded-xl bg-cream p-3"><span className="text-xs text-ink/60">{name}</span><p className="font-display text-2xl text-burgundy">{count}</p></div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink/60">No inventory loaded.</p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-xl text-burgundy">Community Moderation</h2>
        <div className="mt-4 divide-y divide-beige text-sm">
          {posts.map(p => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-burgundy">{p.title}</p>
                <p className="text-xs text-ink/60">Visibility: <strong>{p.visibility}</strong> • Likes: {p.likes_count || 0}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => moderate(p.id, 'public')}><Eye className="h-3.5 w-3.5" /> Public</Button>
                <Button size="sm" variant="secondary" onClick={() => moderate(p.id, 'hidden')}><EyeOff className="h-3.5 w-3.5" /> Hide</Button>
              </div>
            </div>
          ))}
          {!posts.length && <p className="py-4 text-ink/60">No community posts to moderate.</p>}
        </div>
      </Card>
    </div>
  )
}
