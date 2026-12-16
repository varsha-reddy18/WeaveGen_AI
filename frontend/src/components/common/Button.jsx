import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-burgundy text-cream hover:bg-burgundy-dark',
  secondary: 'border border-burgundy text-burgundy hover:bg-burgundy hover:text-cream bg-transparent',
  gold: 'bg-gold text-burgundy-dark hover:brightness-95',
  ghost: 'text-burgundy hover:bg-beige',
  danger: 'bg-red-700 text-white hover:bg-red-800',
}
const SIZES = { sm: 'px-3.5 py-1.5 text-sm', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3 text-base' }

/** Button that becomes a router Link when `to` is given. */
export default function Button({
  variant = 'primary', size = 'md', to, loading = false, disabled = false,
  className = '', children, ...rest
}) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors
    disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </button>
  )
}
