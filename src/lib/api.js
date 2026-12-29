import { SAMPLE_REQUEST, SAMPLE_RESULT } from '../data/sample.js'
import { verifyQuotes } from './brief.js'

const API_URL = import.meta.env.VITE_API_URL

export async function analyzeRequest(text) {
  if (!API_URL) {
    // Demo mode: never show sample results for someone else's text.
    await new Promise((r) => setTimeout(r, 900))
    if (text.trim() !== SAMPLE_REQUEST) {
      throw new Error('Demo mode only reads the sample request. Set VITE_API_URL to analyse your own.')
    }
    return verifyQuotes(SAMPLE_RESULT, text)
  }

  const res = await fetch(`${API_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error(`The analysis failed (${res.status}). Your text is still here, so try again.`)
  return verifyQuotes(await res.json(), text)
}
