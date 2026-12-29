import { useEffect, useRef, useState } from 'react'

export default function CopyButton({ text, label, disabled = false, disabledHint = '', className = '' }) {
  const [message, setMessage] = useState('')
  const timerRef = useRef(null)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  async function copy() {
    if (disabled) return
    if (timerRef.current) clearTimeout(timerRef.current)
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Copied')
    } catch {
      setMessage('Copy failed. Select the text and copy it.')
    }
    timerRef.current = setTimeout(() => setMessage(''), 2000)
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={disabled}
      title={disabled && disabledHint ? disabledHint : undefined}
      className={`rounded-full border border-line px-4 py-2 text-sm transition hover:border-signal disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line ${className}`}
    >
      <span aria-live="polite">{message || label}</span>
    </button>
  )
}
