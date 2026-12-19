import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, PenTool, Images, Bot, Bookmark, Award, ThumbsUp, Layers, ArrowRight } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import api from '../services/api'
import Card from '../components/common/Card'
import Spinner from '../components/common/Spinner'
import EmptyState from '../components/common/EmptyState'
import Button from '../components/common/Button'

const QUICK_ACTIONS = [
  { to: '/generate', title: 'Generate Design', desc: 'Create new design', icon: Sparkles },
  { to: '/editor', title: 'Design Editor', desc: 'Customize patterns', icon: PenTool },
  { to: '/designs', title: 'My Designs', desc: 'View your library', icon: Images },
  { to: '/assistant', title: 'AI Assistant', desc: 'Get design ideas', icon: Bot },
]

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get('/api/users/dashboard')
      .then(res => {
        if (active) setData(res.data)
      })
      .catch(err => {
        if (active) setError(err.response?.data?.detail || 'Could not load dashboard metrics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Creator'
  const stats = data?.stats || { total_designs: 0, saved_designs: 0, favourite_designs: 0, community_likes: 0 }

  const statCards = [
    { label: 'Designs Created', value: stats.total_designs, icon: Layers, accent: 'from-burgundy/10 to-beige/60 border-burgundy/25', iconBg: 'bg-burgundy text-cream' },
    { label: 'Saved Designs', value: stats.saved_designs, icon: Bookmark, accent: 'from-amber-50 to-beige/60 border-gold/40', iconBg: 'bg-gold text-burgundy-dark' },
    { label: 'Favourite Styles', value: stats.favourite_designs, icon: Award, accent: 'from-teal-50 to-beige/60 border-teal-loom/25', iconBg: 'bg-teal-loom text-cream' },
    { label: 'Community Likes', value: stats.community_likes, icon: ThumbsUp, accent: 'from-indigo-50 to-beige/60 border-indigo-loom/25', iconBg: 'bg-indigo-loom text-cream' },
  ]

  return (
    <div className="space-y-7">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Welcome, {displayName}!</h1>
        <p className="mt-1 text-sm text-ink/65">Turn your ideas into beautiful handloom designs with AI.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* 4 Warm Beige Stat Cards */}
      {loading ? (
        <Spinner label="Loading your workspace stats..." />
      ) : (
        <div className="stagger-children grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon, accent, iconBg }) => (
            <div key={label} className={`flex items-start justify-between rounded-2xl border bg-gradient-to-br ${accent} p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated`}>
              <div>
                <p className="font-display text-3xl font-bold text-burgundy">{value}</p>
                <p className="mt-1 text-xs font-medium text-ink/75">{label}</p>
              </div>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-sm ${iconBg}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <section>
        <h2 className="font-display text-lg font-semibold text-ink">Quick Actions</h2>
        <div className="stagger-children mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map(({ to, title, desc, icon: Icon }) => (
            <Link key={to} to={to} className="group">
              <div className="flex items-center gap-3.5 rounded-2xl border border-beige bg-white/95 p-4 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-elevated">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-beige/80 text-burgundy transition-all duration-300 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-burgundy group-hover:to-burgundy-dark group-hover:text-cream">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink group-hover:text-burgundy">{title}</h3>
                  <p className="text-xs text-ink/60">{desc}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Designs */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">Recent Designs</h2>
          <Link to="/designs" className="inline-flex items-center gap-1 text-sm font-semibold text-burgundy hover:underline">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {data?.recent_designs?.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.recent_designs.slice(0, 4).map(d => (
              <Card key={d.id} className="overflow-hidden">
                <div className="h-40 bg-beige">
                  {d.image_url ? <img src={d.image_url} alt={d.title} className="h-full w-full object-cover" /> : null}
                </div>
                <div className="p-3.5">
                  <p className="truncate text-sm font-semibold text-burgundy">{d.title}</p>
                  <p className="text-xs text-ink/60">{d.product_type} • {d.region}</p>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="mt-4 p-6">
            <EmptyState
              title="No saved designs yet"
              description="Generate your first handloom pattern to see it here."
              action={<Button to="/generate">Generate Design</Button>}
            />
          </Card>
        )}
      </section>
    </div>
  )
}
