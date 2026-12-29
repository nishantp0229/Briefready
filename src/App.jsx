import { useState } from 'react'
import { Steps, Details } from './components/Sections.jsx'
import Examples from './components/Examples.jsx'
import Cursor from './components/Cursor.jsx'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import RequestInput from './components/RequestInput.jsx'
import SourcePanel from './components/SourcePanel.jsx'
import ReviewBoard from './components/ReviewBoard.jsx'
import BriefEditor from './components/BriefEditor.jsx'
import Questions from './components/Questions.jsx'
import { analyzeRequest } from './lib/api.js'

export default function App() {
  const [text, setText] = useState('')
  const [review, setReview] = useState(null) // { source, points, questions, run }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState(null)

  async function handleAnalyze() {
    setLoading(true)
    setError('')
    setReview(null)
    try {
      const result = await analyzeRequest(text)
      // Keep the analysed text, so later typing does not move the highlights.
      setReview({ ...result, source: text, run: Date.now() })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div id="top" className="min-h-screen">
      <div className="progress" />
      <div className="ambient" aria-hidden="true" />
      <Cursor />
      <Navbar />
      <main>
        <Hero />
        <RequestInput text={text} setText={setText} onAnalyze={handleAnalyze} loading={loading} error={error} />

        <section id="review" className="mx-auto max-w-6xl scroll-mt-24 px-6">
          {loading && (
            <div aria-label="Loading review" className="grid gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((n) => <div key={n} className="h-28 animate-pulse rounded-xl bg-panel" />)}
            </div>
          )}
          {!loading && !review && (
            <p className="rounded-xl border border-dashed border-line p-10 text-center text-paper/50">
              Your review will appear here.
            </p>
          )}
          {review && (
            <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
              <SourcePanel text={review.source} points={review.points} activeId={activeId} setActiveId={setActiveId} />
              <ReviewBoard points={review.points} activeId={activeId} setActiveId={setActiveId} />
            </div>
          )}
        </section>

        <section id="brief" className="mx-auto mt-16 max-w-6xl scroll-mt-24 px-6">
          {review && (
            <div key={review.run} className="grid items-start gap-6 lg:grid-cols-2">
              <BriefEditor points={review.points} />
              <Questions questions={review.questions} />
            </div>
          )}
        </section>
        <Steps />
        <Examples />
        <Details />
      </main>
      <footer className="border-t border-line px-6 py-10 text-center text-sm text-paper/60">
        BriefReady drafts the brief. You and your client decide what is true.
      </footer>
    </div>
  )
}
