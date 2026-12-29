import { useRef, useState } from 'react'

const STATUS_BADGE = {
  confirmed: { label: 'Confirmed', style: 'border-ok/30 bg-ok/10 text-ok' },
  unclear: { label: 'Needs clarity', style: 'border-unclear/30 bg-unclear/10 text-unclear' },
  missing: { label: 'Missing info', style: 'border-dashed border-missing/30 bg-missing/10 text-missing' },
  custom: { label: 'Custom', style: 'border-signal/40 bg-signal/10 text-signal' },
}

export default function DeliverablesChecklist({ items, setItems }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState('')
  const nextId = useRef(1)

  const safeItems = Array.isArray(items) ? items : []
  const total = safeItems.length
  const completed = safeItems.filter((d) => d.completed).length
  const remaining = total - completed
  const includedCount = safeItems.filter((d) => d.included).length
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0

  function toggleCompleted(id) {
    setItems(safeItems.map((d) => (d.id === id ? { ...d, completed: !d.completed } : d)))
  }

  function toggleIncluded(id) {
    setItems(safeItems.map((d) => (d.id === id ? { ...d, included: !d.included } : d)))
  }

  function removeItem(id) {
    setItems(safeItems.filter((d) => d.id !== id))
  }

  function handleAdd(e) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setFormError('Enter a deliverable title first.')
      return
    }
    setItems([
      ...safeItems,
      {
        id: `d-custom-${nextId.current++}`,
        title: trimmed,
        description: description.trim(),
        category: 'Deliverable',
        status: 'confirmed',
        completed: false,
        included: true,
        custom: true,
      },
    ])
    setTitle('')
    setDescription('')
    setFormError('')
  }

  return (
    <div className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-heading font-bold">Deliverables checklist</h3>
          <p className="mt-1 text-xs text-paper/60">
            Track progress and choose which deliverables appear in the final brief.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs tabular-nums">
          <span className="rounded-full border border-line bg-ink px-3 py-1 text-paper/80">{total} total</span>
          <span className="rounded-full border border-ok/30 bg-ink px-3 py-1 text-ok">{completed} done</span>
          <span className="rounded-full border border-unclear/30 bg-ink px-3 py-1 text-unclear">{remaining} remaining</span>
          <span className="rounded-full border border-signal/30 bg-ink px-3 py-1 text-signal">{includedCount} in brief</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-paper/60">
          <span>Completion progress</span>
          <span className="tabular-nums">{progressPct}%</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Deliverables completion progress"
        >
          <div className="h-full bg-ok transition-[width] duration-300" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {safeItems.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-line bg-ink/40 px-4 py-6 text-center text-sm text-paper/50">
          No deliverables yet. Add a custom deliverable below.
        </p>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {safeItems.map((d) => {
            const badge = d.custom ? STATUS_BADGE.custom : (STATUS_BADGE[d.status] || STATUS_BADGE.unclear)
            return (
              <li
                key={d.id}
                className={`flex flex-col gap-3 rounded-xl border bg-ink p-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                  d.included ? 'border-line' : 'border-dashed border-line opacity-65'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <input
                    id={`del-${d.id}`}
                    type="checkbox"
                    checked={d.completed}
                    onChange={() => toggleCompleted(d.id)}
                    aria-label={`Mark "${d.title}" complete`}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-signal"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`del-${d.id}`}
                        className={`cursor-pointer text-sm font-semibold ${
                          d.completed ? 'text-paper/50 line-through' : 'text-paper'
                        }`}
                      >
                        {d.title}
                      </label>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.style}`}>
                        {badge.label}
                      </span>
                    </div>
                    {d.description && (
                      <p className="mt-1 text-xs text-paper/60">{d.description}</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 pl-7 sm:pl-0">
                  <button
                    type="button"
                    aria-pressed={d.included}
                    onClick={() => toggleIncluded(d.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      d.included
                        ? 'border-ok/40 bg-ok/10 text-ok hover:border-ok'
                        : 'border-line bg-panel text-paper/60 hover:border-paper/40 hover:text-paper'
                    }`}
                  >
                    {d.included ? 'In brief' : 'Excluded'}
                  </button>
                  {d.custom && (
                    <button
                      type="button"
                      onClick={() => removeItem(d.id)}
                      className="rounded-full border border-line px-3 py-1 text-xs text-missing transition hover:border-missing"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <form onSubmit={handleAdd} className="mt-5 rounded-xl border border-line bg-ink/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-paper/60">Add custom deliverable</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (formError) setFormError('') }}
            placeholder="Deliverable title"
            aria-label="Custom deliverable title"
            className="rounded-lg border border-line bg-panel px-3 py-2 text-sm text-paper outline-none focus:border-signal"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            aria-label="Custom deliverable description"
            className="rounded-lg border border-line bg-panel px-3 py-2 text-sm text-paper outline-none focus:border-signal"
          />
          <button
            type="submit"
            className="rounded-full border border-signal/60 bg-signal/15 px-4 py-2 text-xs font-semibold text-paper transition hover:bg-signal hover:text-ink"
          >
            Add deliverable
          </button>
        </div>
        {formError && <p role="alert" className="mt-2 text-xs text-missing">{formError}</p>}
      </form>
    </div>
  )
}
