// Shown when a list has nothing yet: tells the person what to do next.
export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 rounded-2xl border border-dashed border-gold/60 bg-white/60 p-10">
      {Icon && <Icon className="h-10 w-10 text-gold" aria-hidden="true" />}
      <h3 className="text-xl text-burgundy">{title}</h3>
      {text && <p className="max-w-md text-sm text-ink/70">{text}</p>}
      {action}
    </div>
  )
}
