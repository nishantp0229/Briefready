import { useRef, useState } from 'react'
import CopyButton from './CopyButton.jsx'
import { initQuestions } from '../lib/brief.js'

const PRIORITY_STYLE = {
  High: { badge: 'border-missing/40 bg-missing/10 text-missing', activeFilter: 'border-missing bg-missing/15 text-missing' },
  Medium: { badge: 'border-unclear/40 bg-unclear/10 text-unclear', activeFilter: 'border-unclear bg-unclear/15 text-unclear' },
  Low: { badge: 'border-ok/40 bg-ok/10 text-ok', activeFilter: 'border-ok bg-ok/15 text-ok' },
}

const PRIORITIES = ['High', 'Medium', 'Low']

export default function Questions({ questions, items: controlledItems, setItems: controlledSetItems }) {
  const [localItems, setLocalItems] = useState(() => initQuestions(questions))
  const [filter, setFilter] = useState('All')
  const [newText, setNewText] = useState('')
  const [newPriority, setNewPriority] = useState('High')
  const [formError, setFormError] = useState('')
  const nextId = useRef(1)

  const items = controlledItems ?? localItems
  const setItems = controlledSetItems ?? setLocalItems

  const selected = items.filter((q) => q.included !== false && String(q.text || '').trim())
  const message = selected
    .map((q, i) => `${i + 1}. [${q.priority || 'Medium'}] ${q.text}${q.answered ? ' (Answered)' : ''}`)
    .join('\n')

  const counts = {
    All: items.length,
    High: items.filter((q) => q.priority === 'High').length,
    Medium: items.filter((q) => q.priority === 'Medium').length,
    Low: items.filter((q) => q.priority === 'Low').length,
  }

  const visibleItems = filter === 'All' ? items : items.filter((q) => q.priority === filter)

  function toggleIncluded(id) {
    setItems(items.map((q) => (q.id === id ? { ...q, included: q.included === false } : q)))
  }

  function toggleAnswered(id) {
    setItems(items.map((q) => (q.id === id ? { ...q, answered: !q.answered } : q)))
  }

  function updateText(id, text) {
    setItems(items.map((q) => (q.id === id ? { ...q, text } : q)))
  }

  function removeItem(id) {
    setItems(items.filter((q) => q.id !== id))
  }

  function handleAdd(e) {
    e.preventDefault()
    const trimmed = newText.trim()
    if (!trimmed) {
      setFormError('Enter a question before adding.')
      return
    }
    setItems([
      ...items,
      {
        id: `q-custom-${nextId.current++}`,
        priority: newPriority,
        text: trimmed,
        included: true,
        answered: false,
        custom: true,
      },
    ])
    setNewText('')
    setFormError('')
  }

  return (
    <div className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-heading font-bold">Ask the client</h3>
          <p className="mt-1 text-xs text-paper/60">
            Edit, prioritize and select questions to include in the brief and copy list.
          </p>
        </div>
        <CopyButton
          text={message}
          label={`Copy selected (${selected.length})`}
          disabled={selected.length === 0}
          disabledHint="Select at least one question to copy."
        />
      </div>

      {selected.length === 0 && items.length > 0 && (
        <p role="status" className="mt-3 rounded-xl border border-dashed border-unclear/40 bg-unclear/10 px-3 py-2 text-xs text-unclear">
          No questions selected. Check at least one question to copy or include it in the brief.
        </p>
      )}

      <div role="group" aria-label="Filter questions by priority" className="mt-4 flex flex-wrap gap-2">
        {['All', ...PRIORITIES].map((level) => {
          const active = filter === level
          const activeClass = level === 'All'
            ? 'border-signal bg-signal/15 text-paper'
            : PRIORITY_STYLE[level].activeFilter
          return (
            <button
              key={level}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(level)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                active
                  ? activeClass
                  : 'border-line bg-panel text-paper/70 hover:border-paper/40 hover:text-paper'
              }`}
            >
              {level} <span className="ml-1 opacity-75 tabular-nums">{counts[level]}</span>
            </button>
          )
        })}
      </div>

      {visibleItems.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-ink/40 px-4 py-6 text-center text-sm text-paper/50">
          {filter === 'All'
            ? 'No client questions yet. Add one below.'
            : `No ${filter} priority questions.`}
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {visibleItems.map((q) => {
            const pStyle = PRIORITY_STYLE[q.priority] || PRIORITY_STYLE.Medium
            const included = q.included !== false
            return (
              <li
                key={q.id}
                className={`rounded-xl border bg-ink p-4 transition-colors ${
                  included ? 'border-line' : 'border-dashed border-line opacity-65'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-paper/70">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-signal"
                        checked={included}
                        onChange={() => toggleIncluded(q.id)}
                        aria-label={`Include ${q.priority} priority question in brief`}
                      />
                      <span>{included ? 'Selected' : 'Excluded'}</span>
                    </label>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${pStyle.badge}`}>
                      {q.priority || 'Medium'}
                    </span>
                    {q.custom && (
                      <span className="rounded-full border border-signal/40 bg-signal/10 px-2 py-0.5 text-[11px] font-semibold text-signal">
                        Custom
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={Boolean(q.answered)}
                      onClick={() => toggleAnswered(q.id)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                        q.answered
                          ? 'border-ok/40 bg-ok/10 text-ok'
                          : 'border-line text-paper/60 hover:border-paper/40 hover:text-paper'
                      }`}
                    >
                      {q.answered ? 'Answered' : 'Pending'}
                    </button>
                    {q.custom && (
                      <button
                        type="button"
                        onClick={() => removeItem(q.id)}
                        className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-missing transition hover:border-missing"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  aria-label={`${q.priority || 'Medium'} priority question`}
                  rows={2}
                  value={q.text}
                  onChange={(e) => updateText(q.id, e.target.value)}
                  className="mt-2.5 w-full resize-y rounded-lg border border-transparent bg-transparent px-1 py-1 text-sm leading-relaxed text-paper outline-none focus:border-signal/60 focus:ring-1 focus:ring-signal"
                />
              </li>
            )
          })}
        </ol>
      )}

      <form onSubmit={handleAdd} className="mt-4 rounded-xl border border-line bg-ink/60 p-3.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-paper/60">Add custom question</p>
        <div className="mt-2.5 flex flex-col gap-2">
          <input
            type="text"
            value={newText}
            onChange={(e) => { setNewText(e.target.value); if (formError) setFormError('') }}
            placeholder="Write a question to ask your client…"
            aria-label="Custom question text"
            className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm text-paper outline-none focus:border-signal"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value)}
              aria-label="Custom question priority"
              className="rounded-lg border border-line bg-panel px-3 py-1.5 text-xs text-paper outline-none focus:border-signal"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p} priority</option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-full border border-signal/60 bg-signal/15 px-4 py-1.5 text-xs font-semibold text-paper transition hover:bg-signal hover:text-ink"
            >
              Add question
            </button>
          </div>
        </div>
        {formError && <p role="alert" className="mt-2 text-xs text-missing">{formError}</p>}
      </form>
    </div>
  )
}
