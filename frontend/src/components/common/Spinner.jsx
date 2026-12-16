export default function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 p-6 text-burgundy ${className}`}>
      <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-gold border-t-burgundy" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  )
}
