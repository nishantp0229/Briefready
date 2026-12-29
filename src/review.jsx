import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import Cursor from './components/Cursor.jsx'
import RequestInput from './components/RequestInput.jsx'
import SourcePanel from './components/SourcePanel.jsx'
import ReviewBoard from './components/ReviewBoard.jsx'
import DeliverablesChecklist from './components/DeliverablesChecklist.jsx'
import BriefEditor from './components/BriefEditor.jsx'
import Questions from './components/Questions.jsx'
import { analyzeRequest } from './lib/api.js'
import { buildDeliverables, initQuestions } from './lib/brief.js'
import './index.css'

const DEMO_MODE = !import.meta.env.VITE_API_URL

export default function ReviewApp() {
  const [text, setText] = useState('')
  const [review, setReview] = useState(null)
  const [deliverables, setDeliverables] = useState([])
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [pinnedId, setPinnedId] = useState(null)

  async function handleAnalyze() {
    setLoading(true)
    setError('')
    setReview(null)
    setDeliverables([])
    setQuestions([])
    setActiveId(null)
    setPinnedId(null)
    try {
      const result = await analyzeRequest(text)
      setReview({ ...result, source: text, run: Date.now() })
      setDeliverables(buildDeliverables(result.points))
      setQuestions(initQuestions(result.questions))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleClear() {
    setText('')
    setError('')
    setReview(null)
    setDeliverables([])
    setQuestions([])
    setActiveId(null)
    setPinnedId(null)
  }

  return (
    <div id="top" className="workspace min-h-screen">
      <div className="progress" />
      <div className="ambient" aria-hidden="true" />
      <Cursor />
      <header className="fixed top-0 z-30 flex w-full flex-wrap items-center justify-between gap-y-2 border-b border-line bg-ink/60 px-6 py-3 backdrop-blur-md sm:px-12">
        <div className="flex items-center gap-3">
          <a href="index.html" className="font-display text-heading font-extrabold">BriefReady</a>
          <span className="hidden text-line sm:inline" aria-hidden="true">/</span>
          <span className="hidden text-xs text-paper/60 sm:inline">Workspace</span>
        </div>
        <nav aria-label="Workspace" className="flex flex-wrap items-center gap-4 text-xs sm:gap-6 sm:text-sm">
          <a href="#input" className="hover:text-signal">Request</a>
          <a href="#review" className="hover:text-signal">Analysis</a>
          <a href="#deliverables" className="hover:text-signal">Deliverables</a>
          <a href="#brief" className="hover:text-signal">Brief</a>
          {DEMO_MODE && (
            <span className="rounded-full border border-unclear/40 px-2.5 py-0.5 text-xs text-unclear">
              Demo mode
            </span>
          )}
        </nav>
      </header>
      <main className="pb-16">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pt-24 pb-6">
          <div>
            <p className="text-xs font-semibold text-signal">Review workspace</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Review a client request
            </h1>
            <p className="mt-2 max-w-[60ch] text-sm text-paper/70">
              Paste the message below to separate confirmed requirements, unclear wording and missing decisions.
            </p>
          </div>
        </div>

        <RequestInput text={text} setText={setText} onAnalyze={handleAnalyze} loading={loading} error={error} onClear={handleClear} />

        <section id="review" className="mx-auto mt-10 max-w-6xl scroll-mt-24 border-t border-line px-6 pt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-paper/60">Analysis</h2>
            {review && <span className="text-xs text-paper/50">Select a quote or finding to link evidence</span>}
          </div>
          {loading && (
            <div aria-label="Loading review" className="grid gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((n) => <div key={n} className="h-28 animate-pulse rounded-xl bg-panel" />)}
            </div>
          )}
          {!loading && !review && (
            <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-paper/50">
              Your review will appear here.
            </p>
          )}
          {review && (
            <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
              <SourcePanel text={review.source} points={review.points} activeId={activeId} setActiveId={setActiveId} pinnedId={pinnedId} setPinnedId={setPinnedId} />
              <ReviewBoard points={review.points} activeId={activeId} setActiveId={setActiveId} pinnedId={pinnedId} setPinnedId={setPinnedId} />
            </div>
          )}
        </section>

        <section id="deliverables" className="mx-auto mt-12 max-w-6xl scroll-mt-24 border-t border-line px-6 pt-8">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-paper/60">Deliverables</h2>
          {!review && (
            <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-paper/50">
              Your deliverables checklist will appear here after analysis.
            </p>
          )}
          {review && (
            <DeliverablesChecklist items={deliverables} setItems={setDeliverables} />
          )}
        </section>

        <section id="brief" className="mx-auto mt-12 max-w-6xl scroll-mt-24 border-t border-line px-6 pt-8">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-paper/60">Brief &amp; Questions</h2>
          {!review && (
            <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-paper/50">
              Your editable brief and client questions will appear here after analysis.
            </p>
          )}
          {review && (
            <div key={review.run} className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
              <BriefEditor points={review.points} deliverables={deliverables} questions={questions} />
              <Questions questions={review.questions} items={questions} setItems={setQuestions} />
            </div>
          )}
        </section>
      </main>
      <footer className="border-t border-line px-6 py-8 text-center text-sm text-paper/60">
        BriefReady drafts the brief. You and your client decide what is true.
      </footer>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ReviewApp />
  </StrictMode>,
)
