import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import heroLoomImg from '../assets/hero-loom.jpg'

export default function SignupPage() {
  const { signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill in your name, email, and password.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (!agreed) {
      setError('Please agree to the Terms of Service and Privacy Policy.')
      return
    }

    setSubmitting(true)
    try {
      const data = await signUp(email.trim(), password, fullName.trim())
      if (data?.session) {
        navigate('/role', { replace: true })
      } else {
        setSuccess('Account created! Please check your email to confirm your address, then sign in.')
      }
    } catch (err) {
      setError(err.message || 'Could not create account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-61px)] lg:grid-cols-2">
      <div className="flex items-center justify-center bg-cream px-4 py-10 sm:px-8">
        <Card className="w-full max-w-lg p-7 sm:p-8">
          <div className="grid grid-cols-2 border-b border-beige text-center text-sm font-semibold">
            <Link to="/login" className="pb-3 text-ink/50 hover:text-burgundy">Login</Link>
            <span className="border-b-2 border-burgundy pb-3 text-burgundy">Sign Up</span>
          </div>

          <h1 className="mt-6 font-display text-3xl text-burgundy">Create Your Account</h1>
          <p className="mt-1 text-sm text-ink/65">Start designing and innovating with Indian handloom tradition</p>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-ink">Full Name</label>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
                  <input
                    id="signup-name"
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-beige bg-white py-2 pl-9 pr-3 text-sm focus:border-burgundy focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-ink">Email address</label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-xl border border-beige bg-white py-2 pl-9 pr-3 text-sm focus:border-burgundy focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-ink">Password</label>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-beige bg-white py-2 pl-9 pr-9 text-sm focus:border-burgundy focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(s => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 text-ink/45 hover:text-burgundy"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-confirm" className="block text-xs font-medium text-ink">Confirm Password</label>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink/40" />
                  <input
                    id="signup-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border border-beige bg-white py-2 pl-9 pr-9 text-sm focus:border-burgundy focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(s => !s)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-2.5 text-ink/45 hover:text-burgundy"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-ink/75">
              <input
                type="checkbox"
                checked={agreed}
                onChange={e => setAgreed(e.target.checked)}
                className="h-4 w-4 rounded border-beige accent-burgundy"
              />
              <span>
                I agree to the <span className="font-medium text-burgundy">Terms of Service</span> and{' '}
                <span className="font-medium text-burgundy">Privacy Policy</span>
              </span>
            </label>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Sign Up'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-ink/45">
            <div className="h-px flex-1 bg-beige" />
            <span>or sign up with</span>
            <div className="h-px flex-1 bg-beige" />
          </div>

          <Button type="button" variant="secondary" className="w-full" onClick={() => signInWithGoogle().catch(err => setError(err.message))}>
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-sm text-ink/65">
            Already have an account? <Link to="/login" className="font-semibold text-burgundy hover:underline">Login</Link>
          </p>
        </Card>
      </div>

      <div className="relative hidden overflow-hidden lg:flex lg:items-center lg:justify-center">
        <img
          src={heroLoomImg}
          alt="Crimson and gold handloom silk saree"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-burgundy-dark/45" aria-hidden="true" />
        <div className="relative z-10 px-10 text-center">
          <h2 className="font-display text-5xl font-bold leading-tight text-gold drop-shadow">
            Design
            <br />
            Tradition
            <br />
            with AI
          </h2>
        </div>
      </div>
    </div>
  )
}
