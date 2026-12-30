import { SAMPLE_REQUEST, SAMPLE_RESULT } from '../data/sample.js'
import { verifyQuotes } from './brief.js'

const RAW_API_URL = import.meta.env.VITE_API_URL
const API_URL = typeof RAW_API_URL === 'string' ? RAW_API_URL.trim().replace(/\/+$/, '') : ''
const REQUEST_TIMEOUT_MS = 60000

export async function analyzeRequest(text) {
  if (!API_URL) {
    // Demo mode: never show sample results for someone else's text.
    await new Promise((r) => setTimeout(r, 900))
    if (text.trim() !== SAMPLE_REQUEST) {
      throw new Error('Demo mode only reads the sample request. Set VITE_API_URL to analyse your own.')
    }
    return verifyQuotes(SAMPLE_RESULT, text)
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let res
  try {
    res = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('The analysis timed out. Your text is still here, so please try again.')
    }
    throw new Error('Could not reach the analysis server. Your text is still here, so please try again.')
  } finally {
    clearTimeout(timeoutId)
  }

  if (!res.ok) {
    throw new Error(`The analysis failed (${res.status}). Your text is still here, so try again.`)
  }

  let data
  try {
    data = await res.json()
  } catch {
    throw new Error('The server returned an invalid response. Your text is still here, so please try again.')
  }

  if (!data || typeof data !== 'object' || !Array.isArray(data.points)) {
    throw new Error('The analysis response was incomplete. Your text is still here, so please try again.')
  }

  return verifyQuotes(data, text)
}
