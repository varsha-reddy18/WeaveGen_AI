import { NavLink } from 'react-router-dom'
import Logo from '../common/Logo'
import { navForRole } from '../../utils/navigation'

export default function Sidebar({ role, onNavigate }) {
  const items = navForRole(role)
  return (
    <div className="flex h-full flex-col border-r border-beige bg-cream text-ink">
      <div className="px-5 py-5">
        <Logo to="/dashboard" />
      </div>
      <nav aria-label="App" className="flex-1 space-y-1 px-3">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-burgundy to-burgundy-dark text-cream shadow-soft translate-x-0.5'
                  : 'text-ink/75 hover:bg-beige/70 hover:text-burgundy hover:translate-x-1'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-beige px-4 py-3.5">
        <p className="text-xs font-semibold capitalize text-burgundy">{role || 'artisan'} Studio</p>
        <p className="text-[11px] text-ink/55">Handloom Innovation Hub</p>
      </div>
    </div>
  )
}
