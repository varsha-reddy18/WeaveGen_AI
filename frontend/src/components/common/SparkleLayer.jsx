const SPARKLES = [
  { top: '8%', left: '12%', size: 16, delay: '0s', duration: '3.2s', color: '#C6A15B' },
  { top: '16%', left: '78%', size: 12, delay: '0.7s', duration: '2.8s', color: '#681C2B' },
  { top: '28%', left: '91%', size: 18, delay: '1.2s', duration: '3.6s', color: '#E3C380' },
  { top: '42%', left: '6%', size: 14, delay: '0.4s', duration: '3.4s', color: '#164E54' },
  { top: '55%', left: '84%', size: 15, delay: '1.6s', duration: '2.9s', color: '#C6A15B' },
  { top: '68%', left: '18%', size: 11, delay: '2.1s', duration: '3.5s', color: '#8A1C3A' },
  { top: '78%', left: '72%', size: 17, delay: '0.9s', duration: '3.1s', color: '#C6A15B' },
  { top: '88%', left: '38%', size: 13, delay: '1.4s', duration: '2.7s', color: '#1F2F5C' },
  { top: '22%', left: '46%', size: 10, delay: '1.9s', duration: '3.3s', color: '#C6A15B' },
]

export default function SparkleLayer({ dense = false }) {
  const items = dense ? SPARKLES : SPARKLES.slice(0, 6)
  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
      {items.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          width={s.size}
          height={s.size}
          className="sparkle-star absolute"
          style={{
            top: s.top,
            left: s.left,
            color: s.color,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
          fill="currentColor"
        >
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      ))}
    </div>
  )
}
