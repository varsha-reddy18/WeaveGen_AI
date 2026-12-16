import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { AuthContext, AuthProvider } from '../context/AuthContext'
import { navForRole } from '../utils/navigation'

const at = path =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthProvider>
  )

const atAuthed = (path, role = 'designer') =>
  render(
    <AuthContext.Provider
      value={{
        user: { id: 'u-1', email: 'varsha@example.com' },
        profile: { id: 'u-1', email: 'varsha@example.com', full_name: 'Varsha', role, role_selected: true },
        role,
        loading: false,
        configured: true,
        signIn: async () => ({}),
        signUp: async () => ({}),
        signInWithGoogle: async () => {},
        resetPassword: async () => {},
        selectRole: async () => ({}),
        refreshProfile: async () => ({}),
        signOut: async () => {},
      }}
    >
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>
  )

describe('navigation by role', () => {
  const labels = role => navForRole(role).map(i => i.label)
  it('hides admin and designer-only items from artisans', () => {
    const l = labels('artisan')
    expect(l).toContain('Generate Design')
    expect(l).not.toContain('Admin')
    expect(l).not.toContain('Design Analysis')
  })
  it('gives designers analysis and production tools but not admin', () => {
    const l = labels('designer')
    expect(l).toContain('Design Analysis')
    expect(l).toContain('Production Tools')
    expect(l).not.toContain('Admin')
  })
  it('gives admins everything', () => expect(labels('admin')).toContain('Admin'))
  it('shows only unrestricted items when role is unknown', () => {
    expect(labels(null)).not.toContain('Generate Design')
  })
})

describe('routing and auth', () => {
  it('shows the landing page with navbar, hero buttons and footer', () => {
    at('/')
    expect(screen.getByRole('heading', { level: 1, name: /WeaveGen AI/i })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    for (const n of ['Home', 'About', 'Features', 'Community']) {
      expect(within(nav).getByRole('link', { name: n })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('link', { name: /Get Started/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Learn More/i })[0]).toHaveAttribute('href', '/#about')
  })

  it('lists all seven regions on the landing page', () => {
    at('/')
    for (const r of ['Pochampally', 'Mangalagiri', 'Ilkal', 'Baluchari', 'Patola', 'Kanchipuram', 'Sambalpuri']) {
      expect(screen.getByRole('heading', { name: r })).toBeInTheDocument()
    }
  })

  it('opens and closes the mobile menu', async () => {
    at('/')
    expect(screen.queryByTestId('mobile-menu')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByTestId('mobile-menu')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(screen.queryByTestId('mobile-menu')).toBeNull()
  })

  it('redirects unauthenticated /dashboard visits to /login', async () => {
    at('/dashboard')
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome Back' })).toBeInTheDocument()
  })

  it('renders login and signup forms', () => {
    at('/login')
    expect(screen.getByLabelText('Email address')).toBeInTheDocument()
    at('/signup')
    expect(screen.getByRole('heading', { level: 1, name: /Create (Your )?Account/i })).toBeInTheDocument()
  })

  it('shows app sidebar and role-appropriate items when signed in', () => {
    atAuthed('/generate', 'designer')
    const side = screen.getByRole('navigation', { name: 'App' })
    expect(within(side).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(within(side).queryByRole('link', { name: 'Admin' })).toBeNull()
  })

  it('shows a not-found page for unknown addresses', () => {
    at('/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
