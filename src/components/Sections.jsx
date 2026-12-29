import Accordion from './Accordion.jsx'
import Reveal from './Reveal.jsx'

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`

const STEPS = [
  { photo: '1760349748488-bd2a7ef25ea0', title: 'Paste the message', body: 'Copy the chat or email exactly as your client wrote it. No form to fill in and nothing to rephrase first.' },
  { photo: '1748609422318-7301636fb625', title: 'Check what is settled', body: 'Each point is marked Confirmed, Unclear or Missing. Confirmed and unclear points show the words they came from.' },
  { photo: '1677078610072-7f11ebc4d4d7', title: 'Agree before you build', body: 'Edit the draft brief, copy the questions and send them to your client. Update the brief when they reply.' },
]

const STATUSES = [
  { name: 'Confirmed', color: 'text-ok border-ok/40', meaning: 'The client said it.', example: '“It should have a menu page.”' },
  { name: 'Unclear', color: 'text-unclear border-unclear/40', meaning: 'The client said something, but it can be read in several ways.', example: '“Make it modern.”' },
  { name: 'Missing', color: 'text-missing border-missing/40 border-dashed', meaning: 'Nobody has decided it yet.', example: 'No one has said who writes the text.' },
]

const FAQS = [
  { q: 'Will it invent requirements?', a: 'It is designed not to. A confirmed point must quote words found in your request. If the quote is not there, the point is moved to Unclear. You should still read every point.' },
  { q: 'Can I change the brief?', a: 'Yes. The brief and the questions are both editable before you copy them.' },
  { q: 'Does it contact my client?', a: 'No. You copy the text and send it yourself.' },
  { q: 'Who is it for?', a: 'Freelancers and small teams who receive project requests by chat or email.' },
]

const heading = 'font-display text-title font-extrabold'

export function Steps() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-28">
      <h2 className={heading}>How it works</h2>
      <div className="mt-16 space-y-24">
        {STEPS.map((step, i) => (
          <Reveal key={step.title}>
            <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <img src={photo(step.photo)} alt="" loading="lazy" className={`h-72 w-full rounded-3xl border border-line object-cover md:h-96 ${i % 2 ? 'md:order-2' : ''}`} />
              <div>
                <p className="font-display text-6xl font-extrabold text-signal">{i + 1}</p>
                <h3 className="mt-4 font-display text-heading font-bold">{step.title}</h3>
                <p className="mt-4 max-w-[45ch] leading-relaxed text-paper/70">{step.body}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export function Details() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-6 py-28">
        <h2 className={heading}>Three labels, no guessing</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STATUSES.map((s, i) => (
            <Reveal key={s.name} delay={i * 100} className="h-full">
              <article className={`h-full glass rounded-3xl border p-8 ${s.color}`}>
                <h3 className="font-display text-heading font-bold">{s.name}</h3>
                <p className="mt-4 text-paper">{s.meaning}</p>
                <p className="mt-6 text-sm text-paper/60">{s.example}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-28">
        <h2 className={heading}>Questions</h2>
        <div className="mt-10">
          {FAQS.map((item) => (
            <Accordion key={item.q} summary={item.q}>{item.a}</Accordion>
          ))}
        </div>
      </section>

      <section className="mx-6 mb-24 rounded-4xl bg-signal px-6 py-24 text-center text-ink">
        <h2 className={heading}>Got a vague request?</h2>
        <p className="mx-auto mt-4 max-w-[40ch]">Turn it into a list you and your client can agree on.</p>
        <a href="review.html" className="mt-8 inline-block rounded-full bg-ink px-8 py-4 font-semibold text-paper hover:-translate-y-0.5">Review a request</a>
      </section>
    </>
  )
}
  