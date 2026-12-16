import { useEffect, useState } from 'react'
import { User, Settings, Bell, Shield, HelpCircle, CheckCircle2, AlertCircle } from 'lucide-react'
import api from '../services/api'
import useAuth from '../hooks/useAuth'
import Button from '../components/common/Button'
import Card from '../components/common/Card'

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'preferences', label: 'Preferences', icon: Settings },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'privacy', label: 'Privacy & Security', icon: Shield },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
]

const REGIONS = ['Telangana', 'Andhra Pradesh', 'Karnataka', 'West Bengal', 'Gujarat', 'Tamil Nadu', 'Odisha', 'Other']

export default function ProfileSettingsPage() {
  const { user, refreshProfile } = useAuth()
  const [section, setSection] = useState('profile')
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [preferredRegion, setPreferredRegion] = useState('Telangana')
  const [preferredColors, setPreferredColors] = useState(['#681C2B', '#C6A15B', '#FAF6EF'])
  const [prefs, setPrefs] = useState({
    email_notifications: true,
    community_notifications: true,
    generation_notifications: true,
    privacy_public_profile: true,
    default_symmetry: 'Horizontal',
    default_density: 'Medium',
  })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/api/users/profile').then(res => {
      const p = res.data
      setFullName(p.full_name || '')
      setBio(p.bio || '')
      setPreferredRegion(p.preferred_region || 'Telangana')
      if (Array.isArray(p.preferred_colors)) setPreferredColors(p.preferred_colors)
      if (p.preferences) setPrefs(prev => ({ ...prev, ...p.preferences }))
    }).catch(() => {})
  }, [])

  const saveProfile = async e => {
    e.preventDefault()
    setError('')
    setMsg('')
    setSaving(true)
    try {
      await api.put('/api/users/profile', {
        full_name: fullName,
        bio,
        preferred_region: preferredRegion,
        preferred_colors: preferredColors,
      })
      await refreshProfile()
      setMsg('Profile changes saved.')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save profile.')
    } finally {
      setSaving(false)
    }
  }

  const savePrefs = async () => {
    setError('')
    setMsg('')
    setSaving(true)
    try {
      await api.put('/api/users/preferences', prefs)
      setMsg('Preferences updated.')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save preferences.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-ink/65">Manage your account, handloom preferences, and privacy</p>
      </div>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="h-4 w-4" />{error}</div>}
      {msg && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" />{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="p-3 lg:col-span-1">
          <nav className="flex flex-col gap-1">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  section === id ? 'bg-burgundy text-cream' : 'text-ink hover:bg-beige'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>
        </Card>

        <Card className="p-6 lg:col-span-3">
          {section === 'profile' && (
            <form onSubmit={saveProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink">Full Name</label>
                <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink">Email</label>
                <input type="email" value={user?.email || ''} disabled className="mt-1 w-full rounded-xl border border-beige bg-beige/50 px-3 py-2.5 text-sm text-ink/60" />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink">Bio</label>
                <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm" placeholder="Passionate about handloom design and AI innovation." />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-ink">Preferred Region</label>
                  <select value={preferredRegion} onChange={e => setPreferredRegion(e.target.value)} className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2.5 text-sm">
                    {REGIONS.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <span className="block text-sm font-medium text-ink">Preferred Colors</span>
                  <div className="mt-2 flex gap-2">
                    {preferredColors.map((c, idx) => (
                      <input key={idx} type="color" value={c} onChange={e => setPreferredColors(prev => prev.map((v, i) => (i === idx ? e.target.value : v)))} className="h-9 w-9 rounded border border-beige" />
                    ))}
                  </div>
                </div>
              </div>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
            </form>
          )}

          {section === 'preferences' && (
            <div className="space-y-4 text-sm">
              <label className="block">Default Symmetry<select value={prefs.default_symmetry} onChange={e => setPrefs(p => ({ ...p, default_symmetry: e.target.value }))} className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2"><option>Horizontal</option><option>Vertical</option><option>Radial</option><option>None</option></select></label>
              <label className="block">Default Density<select value={prefs.default_density} onChange={e => setPrefs(p => ({ ...p, default_density: e.target.value }))} className="mt-1 w-full rounded-xl border border-beige bg-cream/60 px-3 py-2"><option>Low</option><option>Medium</option><option>High</option></select></label>
              <Button type="button" onClick={savePrefs} disabled={saving}>Save Preferences</Button>
            </div>
          )}

          {section === 'notifications' && (
            <div className="space-y-3 text-sm">
              {[
                ['email_notifications', 'Email notifications'],
                ['community_notifications', 'Community likes & activity'],
                ['generation_notifications', 'Design generation updates'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-xl bg-cream/60 px-4 py-3">
                  <span>{label}</span>
                  <input type="checkbox" checked={Boolean(prefs[key])} onChange={e => setPrefs(p => ({ ...p, [key]: e.target.checked }))} className="h-4 w-4 accent-burgundy" />
                </label>
              ))}
              <Button type="button" onClick={savePrefs} disabled={saving}>Save Notifications</Button>
            </div>
          )}

          {section === 'privacy' && (
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between rounded-xl bg-cream/60 px-4 py-3">
                <span>Show my profile publicly on community posts</span>
                <input type="checkbox" checked={Boolean(prefs.privacy_public_profile)} onChange={e => setPrefs(p => ({ ...p, privacy_public_profile: e.target.checked }))} className="h-4 w-4 accent-burgundy" />
              </label>
              <p className="text-xs text-ink/60">Private designs are always protected by Supabase Row Level Security and signed URLs.</p>
              <Button type="button" onClick={savePrefs} disabled={saving}>Save Privacy Settings</Button>
            </div>
          )}

          {section === 'help' && (
            <div className="space-y-2 text-sm text-ink/75">
              <h2 className="font-display text-lg text-burgundy">WeaveGen AI Help &amp; Support</h2>
              <p>Final-year B.Tech AI &amp; DS major project (CVR College of Engineering).</p>
              <p className="text-xs text-ink/60">For dataset annotation or cGAN training help, see <code>docs/DATASET_REPORT.md</code> and <code>ml/WeaveGen_cGAN_Colab.ipynb</code>.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
