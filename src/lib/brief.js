const QUOTE_CHAR_MAP = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201a': "'",
  '\u201b': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u201e': '"',
  '\u201f': '"',
  '\u2013': '-',
  '\u2014': '-',
}
const HARMLESS_PUNCT = /[.,;:!?]/
const OUTER_PUNCT = /^["'`.,;:!?()[\]\s]+|["'`.,;:!?()[\]\s]+$/g

function buildNormalizedView(text, dropPunct = false) {
  const chars = []
  const indexMap = []
  let lastWasSpace = true
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const mapped = QUOTE_CHAR_MAP[ch] ?? ch
    const treatAsSpace = /\s/.test(mapped) || (dropPunct && HARMLESS_PUNCT.test(mapped))
    if (treatAsSpace) {
      if (!lastWasSpace) {
        chars.push(' ')
        indexMap.push(i)
      }
      lastWasSpace = true
    } else {
      for (const lowered of mapped.toLowerCase()) {
        chars.push(lowered)
        indexMap.push(i)
      }
      lastWasSpace = false
    }
  }
  if (chars.length && chars[chars.length - 1] === ' ') {
    chars.pop()
    indexMap.pop()
  }
  return { normalized: chars.join(''), indexMap }
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Find the exact wording in the request matching a quote (case, curly quotes, whitespace, harmless punctuation).
function findQuote(source, quote) {
  if (typeof source !== 'string' || typeof quote !== 'string') return null

  const search = (dropPunct) => {
    const wanted = buildNormalizedView(quote, dropPunct).normalized.replace(OUTER_PUNCT, '')
    if (!wanted) return null

    const { normalized, indexMap } = buildNormalizedView(source, dropPunct)
    let start = -1
    let end = -1
    if (dropPunct) {
      const match = new RegExp(`(?<!\\w)${escapeRegExp(wanted)}(?!\\w)`).exec(normalized)
      if (!match) return null
      start = match.index
      end = match.index + match[0].length - 1
    } else {
      start = normalized.indexOf(wanted)
      if (start === -1) return null
      end = start + wanted.length - 1
    }
    return source.slice(indexMap[start], indexMap[end] + 1)
  }

  return search(false) || search(true)
}

// An AI can invent quotes. A "confirmed" point must quote words that are really in the request.
export function verifyQuotes(result, original) {
  if (!result || typeof result !== 'object' || !Array.isArray(result.points)) {
    throw new Error('The analysis response was incomplete. Please try again.')
  }
  const source = typeof original === 'string' ? original : ''
  const points = result.points.map((p) => {
    if (!p || typeof p !== 'object') {
      throw new Error('The analysis response contained an invalid finding. Please try again.')
    }
    if (p.status === 'missing') return { ...p, quote: null }
    const matched = p.quote ? findQuote(source, p.quote) : null
    return matched === null
      ? { ...p, status: 'unclear', quote: null }
      : { ...p, quote: matched }
  })
  return { ...result, points }
}

const DELIVERABLE_CATEGORIES = new Set(['deliverable', 'feature'])

export function buildDeliverables(points) {
  const safePoints = Array.isArray(points) ? points : []
  return safePoints
    .filter((p) => {
      const cat = String(p.category || '').toLowerCase()
      if (cat === 'responsibility' || cat === 'acceptance') return false
      return DELIVERABLE_CATEGORIES.has(cat) || p.status === 'confirmed'
    })
    .map((p) => ({
      id: p.id,
      title: p.text,
      description: p.quote ? `Source: “${p.quote}”` : '',
      category: p.category || 'Deliverable',
      status: p.status || 'unclear',
      completed: false,
      included: true,
      custom: false,
    }))
}

export function initQuestions(questions) {
  const safe = Array.isArray(questions) ? questions : []
  return safe.map((q) => ({
    id: q.id,
    priority: q.priority || 'Medium',
    text: q.text || '',
    included: true,
    answered: false,
    custom: false,
  }))
}

export function buildBriefSections(points, { deliverables, questions } = {}) {
  const safePoints = Array.isArray(points) ? points : []
  const confirmed = safePoints.filter((p) => p.status === 'confirmed' && String(p.category || '').toLowerCase() !== 'responsibility')
  const unclear = safePoints.filter((p) => p.status === 'unclear')
  const missing = safePoints.filter((p) => p.status === 'missing')
  const responsibilities = safePoints.filter((p) => String(p.category || '').toLowerCase() === 'responsibility')
  const acceptance = safePoints.filter((p) => String(p.category || '').toLowerCase() === 'acceptance')

  const activeDeliverables = (Array.isArray(deliverables) ? deliverables : buildDeliverables(safePoints))
    .filter((d) => d.included !== false)
  const activeQuestions = (Array.isArray(questions) ? questions : [])
    .filter((q) => q.included !== false && String(q.text || '').trim())

  const overview = safePoints.length === 0
    ? 'To be confirmed — no requirements have been extracted yet.'
    : [
        `Scope summary based on the client request: ${confirmed.length} confirmed, ${unclear.length} unclear and ${missing.length} missing.`,
        activeDeliverables.length > 0
          ? `${activeDeliverables.length} ${activeDeliverables.length === 1 ? 'deliverable is' : 'deliverables are'} currently included in this brief.`
          : 'Deliverables are to be confirmed.',
        (unclear.length > 0 || missing.length > 0)
          ? 'Unresolved items are marked "To be confirmed" and must be agreed before work begins.'
          : 'All extracted points are grounded in the original request.',
      ].join(' ')

  return [
    { key: 'overview', title: 'Project Overview', content: overview },
    {
      key: 'confirmed',
      title: 'Confirmed Requirements',
      content: confirmed.length > 0
        ? confirmed.map((p) => `- ${p.category || 'Requirement'}: ${p.text}${p.quote ? ` (“${p.quote}”)` : ''}`).join('\n')
        : '- To be confirmed',
    },
    {
      key: 'deliverables',
      title: 'Deliverables',
      content: activeDeliverables.length > 0
        ? activeDeliverables.map((d) => {
            const box = d.completed ? '[x]' : '[ ]'
            const note = d.status !== 'confirmed' && !d.custom ? ' (To be confirmed)' : ''
            return `- ${box} ${d.title}${note}`
          }).join('\n')
        : '- To be confirmed (no deliverables selected)',
    },
    {
      key: 'unclear',
      title: 'Unclear Requirements',
      content: unclear.length > 0
        ? unclear.map((p) => `- ${p.category || 'General'}: ${p.text}${p.quote ? ` (“${p.quote}”)` : ''} — To be confirmed`).join('\n')
        : '- None flagged.',
    },
    {
      key: 'missing',
      title: 'Missing Information',
      content: missing.length > 0
        ? missing.map((p) => `- ${p.category || 'General'}: ${p.text} — To be confirmed`).join('\n')
        : '- None flagged.',
    },
    {
      key: 'responsibilities',
      title: 'Client Responsibilities',
      content: responsibilities.length > 0
        ? responsibilities.map((p) => `- ${p.text}${p.status !== 'confirmed' ? ' — To be confirmed' : ''}`).join('\n')
        : '- To be confirmed',
    },
    {
      key: 'questions',
      title: 'Questions for the Client',
      content: activeQuestions.length > 0
        ? activeQuestions.map((q, i) => `${i + 1}. [${q.priority || 'Medium'}] ${q.text}${q.answered ? ' (Answered)' : ''}`).join('\n')
        : '- No client questions selected.',
    },
    {
      key: 'done',
      title: 'Definition of Done',
      content: acceptance.length > 0
        ? acceptance.map((p) => `- ${p.text}${p.status !== 'confirmed' ? ' — To be confirmed' : ''}`).join('\n')
        : '- To be confirmed — acceptance criteria have not been agreed yet.',
    },
  ]
}

export function formatBriefMarkdown(sections) {
  return [
    '# Project Brief (Draft)',
    ...sections.flatMap((s) => ['', `## ${s.title}`, s.content.trim() || '- To be confirmed']),
  ].join('\n')
}

