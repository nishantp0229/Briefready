import { useMemo, useState } from 'react'
import CopyButton from './CopyButton.jsx'
import { buildBriefSections, formatBriefMarkdown } from '../lib/brief.js'

function parseMarkdownSections(raw, template) {
  const regex = /^##\s+(.+)$/gm
  const matches = [...raw.matchAll(regex)]
  if (matches.length !== template.length) return null

  const byTitle = new Map()
  for (let i = 0; i < matches.length; i += 1) {
    const title = matches[i][1].trim()
    const bodyStart = matches[i].index + matches[i][0].length
    const bodyEnd = i + 1 < matches.length ? matches[i + 1].index : raw.length
    byTitle.set(title, raw.slice(bodyStart, bodyEnd).trim())
  }

  const parsed = []
  for (const s of template) {
    if (!byTitle.has(s.title)) return null
    parsed.push({ ...s, content: byTitle.get(s.title) })
  }
  return parsed
}

export default function BriefEditor({ points, deliverables, questions }) {
  const generatedSections = useMemo(
    () => buildBriefSections(points, { deliverables, questions }),
    [points, deliverables, questions],
  )
  const generatedMarkdown = useMemo(
    () => formatBriefMarkdown(generatedSections),
    [generatedSections],
  )

  const [mode, setMode] = useState('structured')
  const [editedSections, setEditedSections] = useState(null)
  const [editedRaw, setEditedRaw] = useState(null)
  const [baselineGen, setBaselineGen] = useState(null)
  const [modeNotice, setModeNotice] = useState('')

  const activeSections = editedSections ?? generatedSections
  const activeMarkdown = editedRaw !== null
    ? editedRaw
    : (editedSections ? formatBriefMarkdown(editedSections) : generatedMarkdown)

  const hasEdits = editedSections !== null || editedRaw !== null
  const upstreamChanged = hasEdits && baselineGen !== null && generatedMarkdown !== baselineGen

  function switchMode(next) {
    setModeNotice('')
    if (next === mode) return
    if (next === 'markdown') {
      if (editedSections) setEditedRaw(formatBriefMarkdown(editedSections))
      setMode('markdown')
      return
    }
    if (editedRaw !== null) {
      const parsed = parseMarkdownSections(editedRaw, generatedSections)
      if (!parsed) {
        setModeNotice('Custom headings detected — staying in Markdown mode so no text is lost.')
        return
      }
      setEditedSections(parsed)
      setEditedRaw(null)
    }
    setMode('structured')
  }

  function updateSection(key, value) {
    if (!hasEdits) setBaselineGen(generatedMarkdown)
    const base = editedSections ?? generatedSections
    setEditedSections(base.map((s) => (s.key === key ? { ...s, content: value } : s)))
  }

  function handleReset() {
    setEditedSections(null)
    setEditedRaw(null)
    setBaselineGen(null)
    setModeNotice('')
  }

  function download(ext, mime) {
    const url = URL.createObjectURL(new Blob([activeMarkdown], { type: mime }))
    const link = document.createElement('a')
    link.href = url
    link.download = `project-brief.${ext}`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="font-display text-heading font-bold">Project brief</h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                hasEdits
                  ? 'border-unclear/40 bg-unclear/10 text-unclear'
                  : 'border-ok/40 bg-ok/10 text-ok'
              }`}
            >
              {hasEdits ? 'Unsaved edits' : 'Synced'}
            </span>
          </div>
          <p className="mt-1 text-xs text-paper/60">
            Includes only selected deliverables and questions. Unresolved items stay marked “To be confirmed”.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Editor mode" className="inline-flex rounded-full border border-line bg-ink p-0.5 text-xs">
            <button
              type="button"
              aria-pressed={mode === 'structured'}
              onClick={() => switchMode('structured')}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                mode === 'structured' ? 'bg-signal text-ink' : 'text-paper/70 hover:text-paper'
              }`}
            >
              Structured
            </button>
            <button
              type="button"
              aria-pressed={mode === 'markdown'}
              onClick={() => switchMode('markdown')}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                mode === 'markdown' ? 'bg-signal text-ink' : 'text-paper/70 hover:text-paper'
              }`}
            >
              Markdown
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-y border-line py-3">
        <CopyButton
          text={activeMarkdown}
          label="Copy brief"
          disabled={!activeMarkdown.trim()}
          disabledHint="Brief is empty."
          className="px-3.5 py-1.5 text-xs"
        />
        <button
          type="button"
          disabled={!activeMarkdown.trim()}
          onClick={() => download('md', 'text/markdown')}
          className="rounded-full border border-line px-3.5 py-1.5 text-xs transition hover:border-signal disabled:cursor-not-allowed disabled:opacity-40"
        >
          Download .md
        </button>
        <button
          type="button"
          disabled={!activeMarkdown.trim()}
          onClick={() => download('txt', 'text/plain')}
          className="rounded-full border border-line px-3.5 py-1.5 text-xs transition hover:border-signal disabled:cursor-not-allowed disabled:opacity-40"
        >
          Download .txt
        </button>
        <button
          type="button"
          disabled={!hasEdits}
          onClick={handleReset}
          className="ml-auto rounded-full border border-line px-3.5 py-1.5 text-xs text-paper/70 transition hover:border-unclear hover:text-unclear disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset to generated
        </button>
      </div>

      {upstreamChanged && (
        <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-unclear/40 bg-unclear/10 px-3 py-2 text-xs text-unclear">
          <span>Deliverables or questions changed. Manual edits are preserved.</span>
          <button
            type="button"
            onClick={handleReset}
            className="font-semibold underline hover:text-paper"
          >
            Sync latest
          </button>
        </div>
      )}

      {modeNotice && (
        <p role="status" className="mt-3 rounded-xl border border-line bg-ink px-3 py-2 text-xs text-paper/70">
          {modeNotice}
        </p>
      )}

      {mode === 'structured' ? (
        <div className="mt-4 space-y-3">
          {activeSections.map((section) => {
            const lineCount = section.content.split('\n').length
            const rows = Math.max(2, Math.min(8, lineCount + 1))
            return (
              <div key={section.key} className="rounded-xl border border-ink/10 bg-paper p-4 text-ink">
                <label
                  htmlFor={`brief-${section.key}`}
                  className="block font-display text-sm font-bold text-ink"
                >
                  {section.title}
                </label>
                <textarea
                  id={`brief-${section.key}`}
                  rows={rows}
                  value={section.content}
                  onChange={(e) => updateSection(section.key, e.target.value)}
                  className="mt-2 w-full resize-y rounded-lg border border-ink/15 bg-paper px-3 py-2 font-sans text-xs leading-relaxed text-ink outline-none focus:border-signal focus:ring-2 focus:ring-signal/40 sm:text-sm"
                />
              </div>
            )
          })}
        </div>
      ) : (
        <textarea
          aria-label="Project brief"
          rows={22}
          value={activeMarkdown}
          onChange={(e) => {
            if (!hasEdits) setBaselineGen(generatedMarkdown)
            setEditedRaw(e.target.value)
          }}
          className="mt-4 w-full resize-y rounded-xl border border-ink/15 bg-paper p-4 font-sans text-xs leading-relaxed text-ink outline-none ring-signal focus:ring-2 sm:text-sm"
        />
      )}
    </div>
  )
}
