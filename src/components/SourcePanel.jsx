import { useEffect, useRef } from 'react'
import { useLinkedSelection } from '../hooks/useLinkedSelection.js'

const MARK_STYLES = {
  confirmed: { idle: 'bg-ok/35 hover:bg-ok/55', active: 'bg-ok/75 ring-2 ring-ink' },
  unclear: { idle: 'bg-unclear/50 hover:bg-unclear/75', active: 'bg-unclear/90 ring-2 ring-ink' },
}

const DOT_COLOR = {
  confirmed: 'bg-ok',
  unclear: 'bg-unclear',
  missing: 'bg-missing',
}

// Shows the original client wording with safely matched verbatim source quotes.
export default function SourcePanel({ text, points, activeId, setActiveId, pinnedId, setPinnedId }) {
  const markRefs = useRef({})
  const { togglePin: toggleMark, handleHoverStart, handleHoverEnd } = useLinkedSelection({
    activeId, setActiveId, pinnedId, setPinnedId,
  })
  const source = typeof text === 'string' ? text : ''
  const lower = source.toLowerCase()
  const safePoints = Array.isArray(points) ? points : []

  // Collect only valid, exact-substring matches for non-missing points.
  const candidates = []
  let unmatchedCount = 0
  for (const p of safePoints) {
    if (p.status === 'missing') continue
    if (typeof p.quote !== 'string' || !p.quote.trim()) continue
    const start = lower.indexOf(p.quote.toLowerCase())
    if (start === -1) {
      unmatchedCount += 1
      continue
    }
    candidates.push({ ...p, start, end: start + p.quote.length })
  }

  candidates.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start))

  // Build non-overlapping segments; try a later exact occurrence before marking as overlapping.
  const placed = []
  const overlapping = []
  let cursor = 0

  for (const item of candidates) {
    let start = item.start
    let end = item.end
    if (start < cursor) {
      const next = lower.indexOf(item.quote.toLowerCase(), cursor)
      if (next !== -1) {
        start = next
        end = next + item.quote.length
      } else {
        overlapping.push(item)
        continue
      }
    }
    placed.push({ ...item, start, end })
    cursor = end
  }

  const parts = []
  let pos = 0
  for (const m of placed) {
    if (m.start > pos) parts.push(source.slice(pos, m.start))
    const style = MARK_STYLES[m.status] || MARK_STYLES.unclear
    const isActive = activeId === m.id
    parts.push(
      <mark
        key={m.id}
        ref={(el) => { markRefs.current[m.id] = el }}
        role="button"
        tabIndex={0}
        aria-pressed={isActive}
        aria-label={`${m.status} evidence for: ${m.text}`}
        onMouseEnter={() => handleHoverStart(m.id)}
        onMouseLeave={() => handleHoverEnd(m.id)}
        onFocus={() => handleHoverStart(m.id)}
        onBlur={() => handleHoverEnd(m.id)}
        onClick={() => toggleMark(m.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            toggleMark(m.id)
          }
        }}
        className={`cursor-pointer rounded px-0.5 text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-signal ${
          isActive ? style.active : style.idle
        }`}
      >
        {source.slice(m.start, m.end)}
      </mark>,
    )
    pos = m.end
  }
  if (pos < source.length) parts.push(source.slice(pos))

  useEffect(() => {
    if (!activeId) return
    const el = markRefs.current[activeId]
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [activeId])

  const missingCount = safePoints.filter((p) => p.status === 'missing').length
  const activePoint = safePoints.find((p) => p.id === activeId)

  return (
    <aside className="flex flex-col rounded-2xl border border-ink/10 bg-paper p-5 text-ink lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:self-start">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink/60">Original request</h3>
        <span className="text-xs text-ink/60 tabular-nums">
          {placed.length} linked {placed.length === 1 ? 'quote' : 'quotes'}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-ink/70">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-ok/60" aria-hidden="true" />
          Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-unclear/80" aria-hidden="true" />
          Unclear
        </span>
        {missingCount > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-missing/70" aria-hidden="true" />
            {missingCount} missing (no quote)
          </span>
        )}
      </div>

      <div className="mt-4 max-h-72 overflow-y-auto pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
        {source ? (
          <p className="whitespace-pre-wrap font-sans text-sm leading-7 text-ink sm:text-[15px]">
            {parts}
          </p>
        ) : (
          <p className="text-sm text-ink/50">No original request text provided.</p>
        )}
      </div>

      {(overlapping.length > 0 || unmatchedCount > 0) && (
        <div className="mt-4 space-y-1.5 border-t border-ink/10 pt-3 text-xs text-ink/70">
          {overlapping.length > 0 && (
            <div>
              <p className="font-semibold text-ink/80">Overlapping quotes:</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {overlapping.map((o) => {
                  const isActive = activeId === o.id
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => toggleMark(o.id)}
                      className={`rounded border px-2 py-0.5 text-[11px] transition ${
                        isActive
                          ? 'border-ink bg-ink text-paper'
                          : 'border-ink/20 bg-ink/5 text-ink hover:border-ink/50'
                      }`}
                    >
                      “{o.quote}”
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {unmatchedCount > 0 && (
            <p className="text-ink/60">
              {unmatchedCount} unverified {unmatchedCount === 1 ? 'quote was' : 'quotes were'} skipped because they did not match the request text.
            </p>
          )}
        </div>
      )}

      {activePoint && (
        <div
          aria-live="polite"
          className="mt-4 rounded-xl border border-ink/15 bg-ink/5 p-3 text-xs text-ink"
        >
          <div className="flex items-center gap-2 font-semibold">
            <span
              className={`inline-block h-2 w-2 rounded-full ${DOT_COLOR[activePoint.status] || 'bg-ink'}`}
              aria-hidden="true"
            />
            <span className="capitalize">{activePoint.status}</span>
            <span className="text-ink/40">·</span>
            <span className="text-ink/70">{activePoint.category || 'General'}</span>
          </div>
          <p className="mt-1 text-ink/90">{activePoint.text}</p>
          {!activePoint.quote && (
            <p className="mt-1 text-ink/60">No direct quote in the original request.</p>
          )}
        </div>
      )}
    </aside>
  )
}
