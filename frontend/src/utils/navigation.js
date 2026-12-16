// Sidebar items. `roles` limits who sees an item (null = everyone signed in).
// This only controls what is SHOWN; real access control is enforced by the backend (Phase 3-4).
import {
  LayoutDashboard, Shirt, Map, Eye, Sparkles, Images, ScanSearch, Factory, Bot, Users, Settings, ShieldCheck,
} from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: null },
  { to: '/product', label: 'Product Selection', icon: Shirt, roles: ['artisan', 'designer', 'admin'] },
  { to: '/region', label: 'Region Mapping', icon: Map, roles: ['artisan', 'designer', 'admin'] },
  { to: '/visualize', label: 'Product Visualization', icon: Eye, roles: ['artisan', 'designer', 'admin'] },
  { to: '/generate', label: 'Generate Design', icon: Sparkles, roles: ['artisan', 'designer', 'admin'] },
  { to: '/designs', label: 'My Designs', icon: Images, roles: null },
  { to: '/analysis', label: 'Design Analysis', icon: ScanSearch, roles: ['designer', 'admin'] },
  { to: '/production', label: 'Production Tools', icon: Factory, roles: ['designer', 'admin'] },
  { to: '/assistant', label: 'AI Assistant', icon: Bot, roles: null },
  { to: '/community', label: 'Community', icon: Users, roles: null },
  { to: '/profile', label: 'Profile & Settings', icon: Settings, roles: null },
  { to: '/admin', label: 'Admin', icon: ShieldCheck, roles: ['admin'] },
]

/** Items visible for a role. Unknown / missing role sees only the unrestricted items. */
export function navForRole(role) {
  return NAV_ITEMS.filter(i => i.roles === null || (role && i.roles.includes(role)))
}

export const PUBLIC_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/#about', label: 'About' },
  { href: '/#features', label: 'Features' },
  { href: '/#community', label: 'Community' },
]
