import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import heroLoomImg from '../assets/hero-loom.jpg'

export default function LoginPage() {
  const { signIn, signInWithGoogle, resetPassword } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }
    setSubmitting(true)
    try {
      const { profile } = await signIn(email.trim(), password)
      if (profile && !profile.role_selected) {
        navigate('/role', { replace: true })
      } else {
        navigate(from, { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Could not sign in. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotPassword = async () => {
    setError('')
    setInfo('')
    if (!email.trim()) {
      setError('Enter your email address above first, then click Forgot password.')
      return
    }
    try {
      await resetPassword(email.trim())
      setInfo('Password reset link sent. Please check your email inbox.')
    } catch (err) {
      setError(err.message || 'Could not send password reset email.')
    }
  }

  const handleGoogle = async () => {
    setError('')
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err.message || 'Google sign-in is not available right now.')
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-61px)] lg:grid-cols-2">
      {/* Left: Cream background + centered login card */}
      <div className="flex items-center justify-center bg-cream px-4 py-10 sm:px-8">
        <Card className="w-full max-w-md p-7 sm:p-8">
          <div className="grid grid-cols-2 border-b border-beige text-center text-sm font-semibold">
            <span className="border-b-2 border-burgundy pb-3 text-burgundy">Login</span>
            <Link to="/signup" className="pb-3 text-ink/50 hover:text-burgundy">Sign Up</Link>
          </div>

          <h1 className="mt-6 font-display text-3xl text-burgundy">Welcome Back</h1>
          <p className="mt-1 text-sm text-ink/65">Login to continue to WeaveGen AI</p>

          {error && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-ink">Email address</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink/40" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-beige bg-white py-2.5 pl-10 pr-3 text-sm focus:border-burgundy focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-ink">Password</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink/40" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-beige bg-white py-2.5 pl-10 pr-10 text-sm focus:border-burgundy focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-ink/45 hover:text-burgundy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-1.5 text-right">
                <button type="button" onClick={handleForgotPassword} className="text-xs font-medium text-burgundy hover:underline">
                  Forgot password?
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Login'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-ink/45">
            <div className="h-px flex-1 bg-beige" />
            <span>or continue with</span>
            <div className="h-px flex-1 bg-beige" />
          </div>

          <Button type="button" variant="secondary" className="w-full" onClick={handleGoogle}>
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-sm text-ink/65">
            Don&apos;t have an account? <Link to="/signup" className="font-semibold text-burgundy hover:underline">Sign Up</Link>
          </p>
        </Card>
      </div>

      {/* Right: Full-bleed handloom fabric + centered gold headline */}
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
