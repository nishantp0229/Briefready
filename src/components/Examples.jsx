import { useEffect, useRef, useState } from 'react'

const EXAMPLES = [
  { kind: 'Bakery', photo: '1704809940297-c8b0fe1c1028', ask: 'A modern website, ASAP.', gap: 'Which date? Which style?' },
  { kind: 'Gym', photo: '1620188467120-5042ed1eb5da', ask: 'Members should be able to book easily.', gap: 'Book what? Is payment needed?' },
  { kind: 'Portfolio', photo: '1659083475067-8ab6af362082', ask: 'Something simple and clean.', gap: 'How many pages? Whose photos?' },
  { kind: 'Shop', photo: '1449247666642-264389f5f5b1', ask: 'We want to sell online soon.', gap: 'How many products? Which payments?' },
  { kind: 'School event', photo: '1758270704286-83476deb3bd1', ask: 'Just a small registration page.', gap: 'What details? Who sees them?' },
]

// The section stays pinned while vertical scrolling moves the cards sideways.
export default function Examples() {
  const section = useRef(null)
  const track = useRef(null)
  const [distance, setDistance] = useState(0)

  useEffect(() => {
    const query = window.matchMedia('(min-width: 800px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)')
    const move = () => {
      const x = Math.max(0, -section.current.getBoundingClientRect().top)
      const max = query.matches ? track.current.scrollWidth - track.current.clientWidth : 0
      track.current.style.transform = `translateX(${-Math.min(x, max)}px)`
    }
    const measure = () => {
      setDistance(query.matches ? track.current.scrollWidth - track.current.clientWidth : 0)
      move()
    }
    measure()
    window.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', measure)
    }
  }, [])

  const pinned = distance > 0

  return (
    <section id="examples" ref={section} style={pinned ? { height: `calc(100vh + ${distance}px)` } : undefined}>
      <div className={pinned ? 'sticky top-0 flex h-screen flex-col justify-center overflow-hidden' : 'py-24'}>
        <h2 className="px-6 font-display text-title font-extrabold sm:px-12">Vague requests</h2>
        <p className="mt-4 px-6 sm:px-12">Illustrative examples of what a request leaves out.</p>
        {/* Below 800px this is an ordinary stacked grid */}
        <div ref={track} className="mt-8 grid gap-6 px-6 sm:px-12 min-[800px]:flex">
          {EXAMPLES.map((item) => (
            <article key={item.kind} className="group flex-none overflow-hidden rounded-2xl border border-line bg-panel transition-colors hover:border-signal min-[800px]:w-120">
              <div className="h-56 overflow-hidden bg-line min-[800px]:h-[32vh]">
                <img
                  src={`https://images.unsplash.com/photo-${item.photo}?auto=format&fit=crop&w=900&q=70`}
                  alt="" loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <p className="text-xs font-semibold text-signal">{item.kind}</p>
                <p className="mt-2 font-display text-heading font-bold leading-tight">“{item.ask}”</p>
                <p className="mt-4 border-t border-line pt-4 text-sm text-unclear">{item.gap}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
