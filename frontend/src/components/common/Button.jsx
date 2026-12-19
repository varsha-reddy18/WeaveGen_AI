import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'btn-sheen bg-gradient-to-r from-burgundy via-burgundy-light to-burgundy-dark text-cream shadow-soft hover:shadow-elevated hover:brightness-105',
  secondary: 'border border-burgundy text-burgundy hover:bg-burgundy hover:text-cream bg-white/70 hover:shadow-soft',
  gold: 'btn-sheen bg-gradient-to-r from-gold via-gold-light to-gold text-burgundy-dark shadow-soft hover:shadow-glow hover:brightness-105',
  ghost: 'text-burgundy hover:bg-beige/80',
  danger: 'btn-sheen bg-gradient-to-r from-red-700 to-red-800 text-white hover:brightness-110 shadow-soft',
}
const SIZES = { sm: 'px-3.5 py-1.5 text-sm', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3 text-base' }

/** Button that becomes a router Link when `to` is given. */
export default function Button({
  variant = 'primary', size = 'md', to, loading = false, disabled = false,
  className = '', children, ...rest
}) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200
    hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]
    disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${VARIANTS[variant]} ${SIZES[size]} ${className}`
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </button>
  )
}
