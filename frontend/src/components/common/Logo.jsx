import { Link } from 'react-router-dom'

export function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#681C2B" />
      {/* warp & weft lines forming a woven diamond */}
      <path d="M16 5 L27 16 L16 27 L5 16Z" fill="none" stroke="#C6A15B" strokeWidth="1.6" />
      <path d="M16 10 L22 16 L16 22 L10 16Z" fill="#C6A15B" />
      <path d="M3 16H29M16 3V29" stroke="#FAF6EF" strokeWidth="0.6" opacity="0.5" />
    </svg>
  )
}

export default function Logo({ to = '/', light = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="WeaveGen AI home">
      <LogoMark />
      <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-cream' : 'text-burgundy'}`}>
        WeaveGen AI
      </span>
    </Link>
  )
}
