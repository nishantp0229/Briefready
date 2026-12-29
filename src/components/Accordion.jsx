import { useState } from 'react'

export default function Accordion({ summary, children }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="border-t border-line pb-6">
      <div
        className="cursor-pointer"
        onClick={() => setExpanded((prev) => !prev)}
        role="button"
        aria-expanded={expanded}
      >
        <span className="font-display text-heading font-bold">{summary}</span>
        <span
          className={[
            'inline-block w-0 h-0 border-s transition-all duration-300 ease-out delay-200',
            expanded
              ? 'border-t-2 border-l-transparent border-r-transparent border-b-transparent' // ▼ open
              : 'border-l-2 border-t-transparent border-b-transparent border-r-transparent', // ▶ closed
          ].join(' ')}
        />
      </div>
      <div
        className={`overflow-hidden ${expanded ? 'max-h-[400px]' : 'max-h-0'} transition-[max-height] duration-300 ease-out delay-200`}
        aria-hidden={!expanded}
      >
        {children}
      </div>
    </div>
  )
}