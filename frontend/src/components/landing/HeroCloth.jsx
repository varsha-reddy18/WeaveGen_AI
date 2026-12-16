import TextilePattern from '../common/TextilePattern'

// A flat cloth split into the three saree regions the app works with: Pallu, Border, Body.
// The cover layer slides away once on load, as if the cloth were being woven into view.
export default function HeroCloth() {
  return (
    <figure className="relative mx-auto w-full max-w-md" aria-label="Illustration of a handloom cloth with body, border and pallu regions">
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-[3rem] rounded-b-xl border-4 border-gold/70 shadow-soft">
        <div className="absolute inset-0 grid grid-cols-[1fr_0.16fr_0.52fr]">
          <TextilePattern type="butta" bg="#681C2B" accent="#C6A15B" alt="#FAF6EF" size={34} />
          <TextilePattern type="temple" bg="#1F5C4A" accent="#C6A15B" alt="#FAF6EF" size={18} />
          <TextilePattern type="paisley" bg="#45121F" accent="#C6A15B" alt="#E8B4B8" size={30} />
        </div>
        <div className="thread-overlay pointer-events-none absolute inset-0" />
        <div className="weave-cover absolute inset-0 bg-cream" />
      </div>
      <figcaption className="mt-3 grid grid-cols-[1fr_0.16fr_0.52fr] text-center text-xs text-ink/60">
        <span>Body</span><span>Border</span><span>Pallu</span>
      </figcaption>
      <p className="mt-1 text-center text-[11px] text-ink/40">Illustrative pattern drawn in code, not AI output</p>
    </figure>
  )
}
