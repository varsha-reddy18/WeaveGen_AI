import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut, Search, Bell } from 'lucide-react'
import Sidebar from './Sidebar'
import SparkleLayer from '../common/SparkleLayer'
import useAuth from '../../hooks/useAuth'
import api from '../../services/api'

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/generate': 'Generate Design',
  '/preview': 'Design Preview & Refinement',
  '/variations': 'Design Preview & Refinement',
  '/product': 'Product Selection',
  '/region': 'Region Mapping',
  '/visualize': 'Product Visualization',
  '/analysis': 'Design Analysis',
  '/editor': 'Design Editor',
  '/designs': 'My Designs',
  '/production': 'Production Tools',
  '/assistant': 'AI Assistant',
  '/community': 'Community',
  '/profile': 'Profile & Settings',
  '/admin': 'Admin Console',
}

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState('')
  const { user, profile, role, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let mounted = true
    if (!user) return undefined
    setNotifLoading(true)
    setNotifError('')
    api
      .get('/api/users/notifications')
      .then(({ data }) => {
        if (!mounted) return
        setNotifications(data.items || [])
        setUnreadCount(Number(data.unread_count) || 0)
      })
      .catch(() => {
        if (mounted) setNotifError('Could not load notifications')
      })
      .finally(() => {
        if (mounted) setNotifLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [user?.id])

  const pageTitle = ROUTE_TITLES[location.pathname] || 'WeaveGen AI'
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Creator'
  const initials = displayName
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  const handleSearch = e => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate('/designs')
    }
  }

  return (
    <div className="app-ambient-bg relative min-h-screen lg:flex">
      <SparkleLayer />
      <aside className="relative z-20 hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar role={role} />
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-burgundy-dark/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">
            <Sidebar role={role} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="handloom-ribbon h-1 w-full" aria-hidden="true" />
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-beige bg-cream/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-burgundy lg:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen(o => !o)}
            >
              {open ? <X /> : <Menu />}
            </button>
            <span className="font-display text-lg font-semibold text-ink">{pageTitle}</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <form onSubmit={handleSearch} className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="w-48 rounded-full border border-beige bg-white py-1.5 pl-9 pr-3 text-sm focus:border-burgundy focus:outline-none lg:w-64"
              />
            </form>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(o => !o)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative rounded-full p-2 text-ink/70 hover:bg-beige hover:text-burgundy"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-burgundy px-1 text-[10px] font-bold text-cream">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-beige bg-white p-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-beige pb-2">
                    <span className="text-xs font-semibold text-burgundy">Notifications</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-xs text-ink/50 hover:text-burgundy">
                      Close
                    </button>
                  </div>
                  {notifLoading ? (
                    <p className="py-4 text-center text-xs text-ink/60">Loading notifications...</p>
                  ) : notifError ? (
                    <p className="py-4 text-center text-xs text-red-700">{notifError}</p>
                  ) : notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-ink/60">No notifications yet.</p>
                  ) : (
                    <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                      {notifications.map(n => (
                        <li key={n.id} className="rounded-xl bg-cream/60 p-2 text-xs text-ink">
                          <p className="font-medium text-burgundy">{n.title || 'Update'}</p>
                          {n.message && <p className="mt-0.5 text-ink/70">{n.message}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={displayName} className="h-8 w-8 rounded-full border border-gold object-cover" />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-burgundy text-xs font-bold text-cream">
                  {initials}
                </div>
              )}
              <div className="hidden text-left leading-tight md:block">
                <p className="text-xs font-semibold text-ink">{displayName}</p>
                <p className="text-[11px] capitalize text-ink/60">{role || 'artisan'}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-burgundy hover:bg-beige"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>
        <main key={location.pathname} className="page-enter flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
