import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import Logo from '../common/Logo'
import Button from '../common/Button'

const LINKS = [
  { href: '/#home', label: 'Home' },
  { href: '/#about', label: 'About' },
  { href: '/#features', label: 'Features' },
  { href: '/#community', label: 'Community' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-beige bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {LINKS.map(l => (
            <a key={l.label} href={l.href} className="text-sm font-medium text-ink/80 transition hover:text-burgundy">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Button to="/login" variant="secondary" size="sm">Login</Button>
          <Button to="/signup" size="sm">Sign Up</Button>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-burgundy md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div data-testid="mobile-menu" className="border-t border-beige bg-cream px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile">
            {LINKS.map(l => (
              <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="text-sm font-medium text-ink">
                {l.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              <Button to="/login" variant="secondary" size="sm" className="flex-1">Login</Button>
              <Button to="/signup" size="sm" className="flex-1">Sign Up</Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
