import { useState } from 'react'
import Reveal from './Reveal.jsx'
import { trackMouse } from '../lib/trackMouse.js'
import { useLinkedSelection } from '../hooks/useLinkedSelection.js'

const STATUS = {
  confirmed: {
    label: 'Confirmed',
    text: 'text-ok',
    border: 'border-ok/40',
    badge: 'bg-ok/10 text-ok border-ok/30',
    activeFilter: 'border-ok bg-ok/15 text-ok',
    quoteBorder: 'border-ok/60',
    empty: 'No confirmed requirements found in this request.',
  },
  unclear: {
    label: 'Unclear',
    text: 'text-unclear',
    border: 'border-unclear/40',
    badge: 'bg-unclear/10 text-unclear border-unclear/30',
    activeFilter: 'border-unclear bg-unclear/15 text-unclear',
    quoteBorder: 'border-unclear/60',
    empty: 'No unclear wording flagged in this request.',
  },
  missing: {
    label: 'Missing',
    text: 'text-missing',
    border: 'border-missing/40 border-dashed',
    badge: 'bg-missing/10 text-missing border-missing/30 border-dashed',
    activeFilter: 'border-dashed border-missing bg-missing/15 text-missing',
    quoteBorder: 'border-missing/60',
    empty: 'No missing decisions flagged in this request.',
  },
}

const BAR = { confirmed: 'bg-ok', unclear: 'bg-unclear', missing: 'bg-missing' }
const STATUS_KEYS = Object.keys(STATUS)

function getSummaryText(counts, total) {
  if (total === 0) return 'No requirements were extracted from this request.'
  const open = counts.unclear + counts.missing
  if (open === 0) return 'All extracted requirements are confirmed with source evidence.'
  const details = []
  if (counts.unclear > 0) details.push(`${counts.unclear} unclear`)
  if (counts.missing > 0) details.push(`${counts.missing} missing`)
  return `${counts.confirmed} of ${total} confirmed — ${open} open (${details.join(', ')}) to clarify before work begins.`
}

export default function ReviewBoard({ points, activeId, setActiveId, pinnedId, setPinnedId }) {
  const [filter, setFilter] = useState('all')
  const { togglePin: selectCard, handleHoverStart, handleHoverEnd } = useLinkedSelection({
    activeId, setActiveId, pinnedId, setPinnedId,
  })
  const safePoints = Array.isArray(points) ? points : []
  const grouped = { confirmed: [], unclear: [], missing: [] }
  for (const point of safePoints) {
    if (grouped[point.status]) grouped[point.status].push(point)
  }
  const counts = {
    confirmed: grouped.confirmed.length,
    unclear: grouped.unclear.length,
    missing: grouped.missing.length,
  }
  const total = counts.confirmed + counts.unclear + counts.missing

  const visibleKeys = filter === 'all' ? STATUS_KEYS : [filter]
  const activePoint = safePoints.find((p) => p.id === activeId)
  const activeHiddenByFilter = activePoint && filter !== 'all' && activePoint.status !== filter


  return (
    <div className="space-y-5">
      {/* Task 3: Analysis Overview */}
      <div className="glass rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {STATUS_KEYS.map((key) => {
            const meta = STATUS[key]
            const count = counts[key]
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <div
                key={key}
                className={`rounded-xl border bg-ink/60 px-3 py-2.5 sm:px-4 ${meta.border}`}
              >
                <p className={`text-xs font-semibold ${meta.text}`}>{meta.label}</p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl font-extrabold text-paper tabular-nums">{count}</span>
                  <span className="text-xs text-paper/50 tabular-nums">{pct}%</span>
                </div>
              </div>
            )
          })}
        </div>

        <div
          className="mt-4 flex h-2 overflow-hidden rounded-full bg-line"
          role="img"
          aria-label={`${counts.confirmed} confirmed, ${counts.unclear} unclear, ${counts.missing} missing`}
        >
          {total > 0 && STATUS_KEYS.map((key) => (
            counts[key] > 0 ? (
              <div
                key={key}
                className={`${BAR[key]} transition-[flex-grow] duration-300`}
                style={{ flexGrow: counts[key] }}
              />
            ) : null
          ))}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-paper/70">
          {getSummaryText(counts, total)}
        </p>
      </div>

      {/* Task 5: Findings Explorer filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Filter findings" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              filter === 'all'
                ? 'border-signal bg-signal/15 text-paper'
                : 'border-line bg-panel text-paper/70 hover:border-paper/40 hover:text-paper'
            }`}
          >
            All <span className="ml-1 opacity-75 tabular-nums">{total}</span>
          </button>
          {STATUS_KEYS.map((key) => {
            const meta = STATUS[key]
            const active = filter === key
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(key)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? meta.activeFilter
                    : 'border-line bg-panel text-paper/70 hover:border-paper/40 hover:text-paper'
                }`}
              >
                {meta.label} <span className="ml-1 opacity-75 tabular-nums">{counts[key]}</span>
              </button>
            )
          })}
        </div>

        {activeHiddenByFilter && (
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="text-xs text-signal underline hover:text-paper"
          >
            Show active ({STATUS[activePoint.status]?.label})
          </button>
        )}
      </div>

      {/* Grouped Findings */}
      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-panel/50 p-8 text-center text-sm text-paper/50">
          No findings available to review for this request.
        </p>
      ) : (
        <div className="space-y-6">
          {visibleKeys.map((key) => {
            const meta = STATUS[key]
            const items = grouped[key]
            return (
              <div key={key}>
                <h3 className={`font-display text-lg font-bold ${meta.text}`}>
                  {meta.label} ({items.length})
                </h3>
                {items.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-line px-4 py-5 text-sm text-paper/50">
                    {meta.empty}
                  </p>
                ) : (
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {items.map((p, i) => {
                      const isActive = activeId === p.id
                      return (
                        <li key={p.id}>
                          <Reveal delay={i * 40} className="h-full">
                            <div
                              role="button"
                              tabIndex={0}
                              aria-pressed={isActive}
                              onMouseMove={trackMouse}
                              onMouseEnter={() => handleHoverStart(p.id)}
                              onMouseLeave={() => handleHoverEnd(p.id)}
                              onFocus={() => handleHoverStart(p.id)}
                              onBlur={() => handleHoverEnd(p.id)}
                              onClick={() => selectCard(p.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  selectCard(p.id)
                                }
                              }}
                              className={`spotlight flex h-full cursor-pointer flex-col rounded-xl border p-4 transition-colors ${meta.border} ${
                                isActive ? 'bg-line ring-1 ring-paper/60' : 'bg-panel'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-xs font-semibold uppercase tracking-wider ${meta.text}`}>
                                  {p.category || 'General'}
                                </span>
                                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                                  {meta.label}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-paper">{p.text}</p>
                              {p.quote ? (
                                <p className={`mt-auto pt-3 text-xs text-paper/60`}>
                                  <span className={`block border-l-2 pl-2.5 italic ${meta.quoteBorder}`}>
                                    “{p.quote}”
                                  </span>
                                </p>
                              ) : (
                                <p className="mt-auto pt-3 text-xs text-paper/40">
                                  {key === 'missing'
                                    ? 'No decision stated in the request.'
                                    : 'No matching quote in the request.'}
                                </p>
                              )}
                            </div>
                          </Reveal>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
