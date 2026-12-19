import {
  Sparkles, Palette, ScanSearch, Shirt, PenTool, Bot, Users, Images, CheckCircle2, ArrowRight,
} from 'lucide-react'
import Button from '../components/common/Button'
import TextilePattern from '../components/common/TextilePattern'
import heroLoomImg from '../assets/hero-loom.jpg'

const STATS = [
  { value: '206+', label: 'Unique Handloom Images' },
  { value: '8', label: 'Regional Traditions' },
  { value: 'AI-Powered', label: 'Design Generation' },
]

const FEATURES = [
  { icon: Sparkles, title: 'Generate with a cGAN', text: 'Choose conditions and a conditional GAN produces pattern variations for you to review.' },
  { icon: Palette, title: 'Color recommendations', text: 'K-Means clustering reads dominant colors and suggests palettes that sit well together.' },
  { icon: ScanSearch, title: 'Design analysis', text: 'Check symmetry, density, color distance and similarity before a design goes anywhere.' },
  { icon: Shirt, title: 'Product visualization', text: 'See a pattern on the body, border and pallu of a saree, or on a dupatta, stole or lehenga.' },
  { icon: PenTool, title: 'Design editor', text: 'Recolor, mirror, resize motifs and adjust density. Your original is always kept.' },
  { icon: Images, title: 'Design library', text: 'Save, favourite, group into collections and download your designs.' },
  { icon: Bot, title: 'AI design assistant', text: 'Ask about motifs, color pairings and modern ideas for traditional weaves.' },
  { icon: Users, title: 'Community', text: 'Share designs, like the ones you admire and take part in design challenges.' },
]

const REGIONS = [
  { name: 'Pochampally', place: 'Telangana', note: 'Ikat geometry', type: 'diamond', bg: '#7A1F2B', accent: '#F2E8D5', alt: '#1F2F5C' },
  { name: 'Mangalagiri', place: 'Andhra Pradesh', note: 'Cotton with bold borders', type: 'geometric', bg: '#EFE5D8', accent: '#8B1E2D', alt: '#C6A15B' },
  { name: 'Ilkal', place: 'Karnataka', note: 'Temple-inspired borders', type: 'temple', bg: '#8A1C3A', accent: '#E9C46A', alt: '#FAF6EF' },
  { name: 'Baluchari', place: 'West Bengal', note: 'Narrative paisley motifs', type: 'paisley', bg: '#4A1530', accent: '#E8D6A0', alt: '#C6A15B' },
  { name: 'Patola', place: 'Gujarat', note: 'Double-ikat geometry', type: 'diamond', bg: '#B3202F', accent: '#2A6F5C', alt: '#F2E8D5' },
  { name: 'Kanchipuram', place: 'Tamil Nadu', note: 'Silk with contrast borders', type: 'butta', bg: '#6A1B6E', accent: '#E3B341', alt: '#FAF6EF' },
  { name: 'Sambalpuri', place: 'Odisha', note: 'Ikat motifs', type: 'diamond', bg: '#2B1B17', accent: '#C0392B', alt: '#F2E8D5' },
]

export default function LandingPage() {
  return (
    <>
      {/* 1. Split Cream + Handloom Loom Hero */}
      <section id="home" className="relative overflow-hidden border-b border-beige bg-cream">
        <div className="mx-auto grid max-w-7xl items-center lg:grid-cols-12">
          {/* Left Content */}
          <div className="relative z-10 px-4 py-14 sm:px-6 lg:col-span-6 lg:py-20">
            <span className="glow-pulse inline-flex items-center gap-2 rounded-full border border-gold/50 bg-beige/75 px-3.5 py-1 text-xs font-medium text-burgundy">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-gold" aria-hidden="true" />
              Preserving tradition. Enabling innovation.
            </span>

            <h1 className="mt-5 font-display text-5xl font-bold leading-tight text-burgundy sm:text-6xl">
              WeaveGen AI
            </h1>
            <p className="mt-3 font-display text-2xl leading-snug text-ink sm:text-3xl">
              Generative Intelligence for Handloom Design Innovation
            </p>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/75 sm:text-base">
              Empowering artisans, designers, and cooperatives with AI-driven pattern generation, regional style mapping,
              and production-ready textile visualization while honoring centuries of Indian handloom heritage.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button to="/signup" size="lg">Get Started</Button>
              <Button to="/#about" variant="secondary" size="lg">Learn More</Button>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-beige pt-6">
              {STATS.map(s => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-display text-2xl font-bold text-burgundy sm:text-3xl">{s.value}</dd>
                  <p className="mt-0.5 text-xs text-ink/65" aria-hidden="true">{s.label}</p>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Handloom Loom Visual with soft cream diagonal blend */}
          <div className="relative h-80 sm:h-[420px] lg:col-span-6 lg:h-[560px]">
            <img
              src={heroLoomImg}
              alt="Traditional Indian wooden handloom weaving a crimson and gold silk saree"
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-36 bg-gradient-to-r from-cream via-cream/70 to-transparent lg:block"
            />
          </div>
        </div>
      </section>

      {/* 2. About WeaveGen AI */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">About WeaveGen AI</p>
            <h2 className="mt-2 font-display text-3xl text-burgundy sm:text-4xl">From Heritage to Innovation</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/75 sm:text-base">
              WeaveGen AI blends tradition with technology to help designers, artisans and cooperatives create unique handloom
              patterns, explore regional styles and bring designs to life across sarees, dupattas, stoles, and lehengas.
            </p>
          </div>

          <div className="flex items-center justify-center gap-4">
            <div className="h-56 w-48 overflow-hidden rounded-2xl border border-beige shadow-soft">
              <TextilePattern type="diamond" bg="#7A1F2B" accent="#E8D6A0" alt="#C6A15B" size={28} label="Handloom swatch" />
            </div>
            <div className="flex flex-col gap-3">
              {['#681C2B', '#C6A15B', '#1B4D3E'].map(c => (
                <span key={c} className="h-7 w-7 rounded-full border border-beige shadow-sm" style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-beige bg-white p-6 shadow-soft">
            <h3 className="font-display text-xl text-burgundy">What Makes Us Unique?</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink/80">
              {[
                'Conditional GAN (cGAN) pattern generation',
                'Trained on deduplicated regional handloom datasets',
                'K-Means color & symmetry analysis',
                'Multi-region Saree Body, Border & Pallu visualization',
                'Built for artisans, designers & cooperatives',
              ].map(pt => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Features */}
      <section id="features" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-3xl text-burgundy sm:text-4xl">Everything from idea to preview</h2>
          <ul className="stagger-children mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="group flex flex-col gap-2 rounded-2xl border border-beige/70 border-t-4 border-t-gold bg-cream/40 p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-elevated">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy/10 text-burgundy transition-transform duration-300 group-hover:scale-110 group-hover:bg-burgundy group-hover:text-cream">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-burgundy">{title}</h3>
                <p className="text-sm leading-relaxed text-ink/70">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Regional Traditions */}
      <section id="regions" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-3xl text-burgundy sm:text-4xl">Handloom traditions across India</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink/70">
          Explore regional traditions including Pochampally, Mangalagiri, Ilkal, Baluchari, Patola, Kanchipuram, and Sambalpuri.
        </p>
        <ul className="stagger-children mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
          {REGIONS.map(r => (
            <li key={r.name} className="group">
              <div className="h-32 overflow-hidden rounded-xl border border-beige shadow-soft transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-gold group-hover:shadow-elevated">
                <div className="h-full w-full transition-transform duration-500 group-hover:scale-110">
                  <TextilePattern type={r.type} bg={r.bg} accent={r.accent} alt={r.alt} size={24} label={`${r.name} style swatch`} />
                </div>
              </div>
              <h3 className="mt-2.5 text-sm font-semibold text-burgundy transition-colors group-hover:text-burgundy-light">{r.name}</h3>
              <p className="text-xs text-ink/60">{r.place}</p>
              <p className="text-xs text-ink/50">{r.note}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. Community CTA */}
      <section id="community" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-beige p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl text-burgundy sm:text-4xl">A place to share what you make</h2>
            <p className="mt-3 text-ink/75">
              Post designs from your library, find inspiration in what others share, and join design challenges.
            </p>
          </div>
          <Button to="/signup" size="lg">
            Create your account <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </section>
    </>
  )
}
