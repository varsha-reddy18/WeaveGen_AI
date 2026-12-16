import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Palette, Sparkles, ShieldCheck, AlertCircle } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import Button from '../components/common/Button'
import Card from '../components/common/Card'

const ROLES = [
  {
    id: 'artisan',
    title: 'Artisan',
    description: 'Explore traditional designs, generate new patterns, save your favourites, and view design history.',
    icon: Sparkles,
    selectable: true,
  },
  {
    id: 'designer',
    title: 'Designer',
    description: 'Generate and customize patterns, run AI design analysis, use the interactive editor, and manage collections.',
    icon: Palette,
    selectable: true,
  },
  {
    id: 'admin',
    title: 'Admin',
    description: 'Manage users, uploaded designs, community moderation, and dataset verification. Provisioned by system administrators.',
    icon: ShieldCheck,
    selectable: false,
  },
]

export default function RoleSelectionPage() {
  const { selectRole, role: currentRole } = useAuth()
  const navigate = useNavigate()
  const [saving, setSaving] = useState('')
  const [error, setError] = useState('')

  const handleSelect = async roleId => {
    setError('')
    setSaving(roleId)
    try {
      await selectRole(roleId)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Could not save role.')
    } finally {
      setSaving('')
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="font-display text-4xl text-burgundy">Choose Your Role</h1>
        <p className="mt-2 text-ink/70">Select the role that best describes how you will use WeaveGen AI</p>
      </div>

      {error && (
        <div role="alert" className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {ROLES.map(({ id, title, description, icon: Icon, selectable }) => {
          const isCurrent = currentRole === id
          return (
            <Card key={id} className={`flex flex-col justify-between p-6 text-center ${isCurrent ? 'ring-2 ring-burgundy' : ''}`}>
              <div>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-beige text-burgundy">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-2xl text-burgundy">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{description}</p>
              </div>
              <div className="mt-6">
                {selectable ? (
                  <Button
                    className="w-full"
                    disabled={Boolean(saving)}
                    onClick={() => handleSelect(id)}
                  >
                    {saving === id ? 'Saving...' : `Select ${title}`}
                  </Button>
                ) : (
                  <Button className="w-full" variant="secondary" disabled>
                    Admin Provisioned
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
