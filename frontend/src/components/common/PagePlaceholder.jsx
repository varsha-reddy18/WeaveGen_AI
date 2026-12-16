import { Hammer } from 'lucide-react'
import Card from './Card'

/** Honest placeholder for screens built in a later phase: says what it will do and when. */
export default function PagePlaceholder({ title, description, phase, features = [] }) {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl text-burgundy">{title}</h1>
      <p className="mt-1 text-ink/70">{description}</p>
      <Card className="mt-8 p-8">
        <div className="flex items-center gap-3 text-burgundy">
          <Hammer className="h-6 w-6 text-gold" aria-hidden="true" />
          <h2 className="text-xl">Not built yet: planned for Phase {phase}</h2>
        </div>
        {features.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ink/80">
            {features.map(f => <li key={f}>{f}</li>)}
          </ul>
        )}
      </Card>
    </div>
  )
}
