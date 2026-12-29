import { trackMouse } from '../lib/trackMouse.js'

const WORDS = ['Stop', 'guessing.', 'Start', 'agreeing.']
const PHOTO = 'https://images.unsplash.com/photo-1677078610072-7f11ebc4d4d7?auto=format&fit=crop&w=1920&q=70'

export default function Hero() {
  return (
    <section onMouseMove={trackMouse} className="hero flex min-h-svh items-center justify-center px-4 py-24 text-center sm:px-8">
      {/* Layer 1: full-bleed photo. Layers 2 and 3: glass panel, then glass cards. */}
      <img src={PHOTO} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-25" />

      <div className="relative w-full max-w-5xl">
        <div className="glass rounded-4xl px-6 py-16 sm:px-16 sm:py-24">
          <p className="text-sm font-semibold text-signal">Clear briefs before work begins</p>
          <h1 aria-label={WORDS.join(' ')} className="mx-auto mt-4 max-w-[11ch] font-display text-display font-extrabold tracking-tight">
            {WORDS.map((word, i) => (
              <span key={word} aria-hidden="true">
                <span className={`word ${i > 1 ? 'text-signal' : ''}`} style={{ '--i': i }}>{word}</span>{' '}
              </span>
            ))}
          </h1>
          <p className="mx-auto mt-8 max-w-[48ch] text-paper/80">
            Paste a client request. See what is confirmed, what is unclear and what nobody has decided yet.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a href="review.html" className="shine rounded-full px-8 py-4 font-semibold text-ink">Review a request</a>
            <a href="#examples" className="glass rounded-full px-8 py-4 hover:text-signal">See examples</a>
          </div>
        </div>

        <p aria-hidden="true" className="glass float absolute -left-8 -top-8 hidden rounded-2xl px-6 py-4 text-sm text-ok lg:block">
          Confirmed: “a menu page”
        </p>
        <p aria-hidden="true" className="glass float absolute -bottom-8 -right-8 hidden rounded-2xl px-6 py-4 text-sm text-unclear lg:block">
          Unclear: “modern”
        </p>
      </div>
    </section>
  )
}
