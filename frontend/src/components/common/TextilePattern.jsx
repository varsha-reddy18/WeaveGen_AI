// Draws a repeating handloom-style pattern as SVG. These are ILLUSTRATIVE visuals
// made in code (not AI model output). Real AI designs come from the cGAN in later phases.
import { useId } from 'react'

const MOTIFS = {
  // small six-petal flower (butta)
  butta: c => (
    <g>
      {[0, 60, 120, 180, 240, 300].map(a => (
        <ellipse key={a} cx="0" cy="-5.5" rx="2.4" ry="4.8" transform={`rotate(${a})`} fill={c.accent} />
      ))}
      <circle r="2.4" fill={c.alt} />
    </g>
  ),
  // ikat-style diamond
  diamond: c => (
    <g transform="rotate(45)">
      <rect x="-6" y="-6" width="12" height="12" fill={c.accent} />
      <rect x="-2.6" y="-2.6" width="5.2" height="5.2" fill={c.alt} />
    </g>
  ),
  // paisley (teardrop with curl)
  paisley: c => (
    <g transform="rotate(-35)">
      <path d="M0 -10 C8 -6 9 4 0 10 C-8 5 -7 -5 0 -10Z" fill={c.accent} />
      <path d="M0 -4 C3 -2 3 3 0 5 C-3 3 -3 -2 0 -4Z" fill={c.alt} />
    </g>
  ),
  // lattice cross
  geometric: c => (
    <g>
      <rect x="-1.4" y="-8" width="2.8" height="16" fill={c.accent} />
      <rect x="-8" y="-1.4" width="16" height="2.8" fill={c.accent} />
      <circle r="2.6" fill={c.alt} />
    </g>
  ),
  // temple-border triangles
  temple: c => (
    <g>
      <path d="M-8 7 L0 -7 L8 7Z" fill={c.accent} />
      <path d="M-3.5 7 L0 0 L3.5 7Z" fill={c.alt} />
    </g>
  ),
}

export default function TextilePattern({
  type = 'butta', bg = '#681C2B', accent = '#C6A15B', alt = '#FAF6EF',
  size = 28, className = '', label,
}) {
  const id = useId().replace(/:/g, '')
  const c = { accent, alt }
  const half = size / 2
  return (
    <svg
      className={className}
      width="100%" height="100%" preserveAspectRatio="xMidYMid slice"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <rect width={size} height={size} fill={bg} />
          <g transform={`translate(${half} ${half})`}>{MOTIFS[type](c)}</g>
          {/* small dots at the tile corners give a brick-like half-drop repeat */}
          {[[0, 0], [size, 0], [0, size], [size, size]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill={accent} opacity="0.85" />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
