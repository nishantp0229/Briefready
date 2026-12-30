import { useState } from 'react'
import { SAMPLE_REQUEST } from '../data/sample.js'

const MAX_REQUEST_LENGTH = 12000

export default function RequestInput({ text, setText, onAnalyze, loading, error, onClear }) {
  const [validation, setValidation] = useState('')
  const trimmed = text.trim()
  const isSample = trimmed === SAMPLE_REQUEST
  const message = validation || error

  function submit() {
    if (loading) return
    if (!trimmed) {
      setValidation('Paste a client request before reviewing.')
      return
    }
    setValidation('')
    onAnalyze()
  }

  function handleChange(e) {
    setText(e.target.value)
    if (validation) setValidation('')
  }

  function handleSample() {
    setText(SAMPLE_REQUEST)
    setValidation('')
  }

  function handleClear() {
    setValidation('')
    if (onClear) onClear()
    else setText('')
  }

  return (
    <section id="input" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-24">
      <div className="beam shadow-2xl shadow-signal/20">
        <form
          aria-busy={loading}
          onSubmit={(e) => { e.preventDefault(); submit() }}
          className="rounded-[calc(1rem-2px)] bg-panel/80 p-5 backdrop-blur-xl sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <label htmlFor="request" className="block font-display text-lg font-bold text-paper">
                Client request
              </label>
              <p className="mt-1 text-xs text-paper/60">
                Paste the chat, email or brief exactly as your client wrote it.
              </p>
            </div>
            <span
              className={`text-xs tabular-nums ${text.length >= MAX_REQUEST_LENGTH - 500 ? 'text-unclear' : 'text-paper/50'}`}
              aria-live="polite"
            >
              {text.length} / {MAX_REQUEST_LENGTH} characters
            </span>
          </div>

          <textarea
            id="request"
            rows={5}
            maxLength={MAX_REQUEST_LENGTH}
            value={text}
            onChange={handleChange}
            placeholder="Paste the chat or email here…"
            disabled={loading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault()
                submit()
              }
            }}
            className="mt-3 w-full resize-y rounded-xl border border-line bg-ink p-4 text-sm leading-relaxed outline-none ring-signal/60 transition focus:border-signal focus:ring-2 disabled:opacity-60"
          />

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading}
                aria-pressed={isSample}
                onClick={handleSample}
                className={`rounded-full border px-3 py-1.5 text-xs transition disabled:opacity-40 ${
                  isSample
                    ? 'border-signal/60 bg-signal/10 text-paper'
                    : 'border-line text-paper/70 hover:border-signal hover:text-paper'
                }`}
              >
                Sample: Bakery website
              </button>
              {(text.length > 0 || error) && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleClear}
                  className="rounded-full border border-line px-3 py-1.5 text-xs text-paper/60 transition hover:border-paper/40 hover:text-paper disabled:opacity-40"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-paper/40 sm:inline">Ctrl/Cmd + Enter</span>
              <button
                type="submit"
                disabled={!trimmed || loading}
                className="shine w-full rounded-full px-7 py-2 text-sm font-semibold text-ink transition hover:-translate-y-0.5 active:scale-95 disabled:opacity-40 disabled:hover:translate-y-0 sm:w-auto"
              >
                {loading ? 'Reading…' : 'Review request'}
              </button>
            </div>
          </div>

          {message && (
            <p role="alert" className="mt-4 rounded-xl border border-dashed border-missing/40 bg-missing/10 px-4 py-2.5 text-sm text-missing">
              {message}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}
