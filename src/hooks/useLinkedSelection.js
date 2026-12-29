import { useEffect, useRef } from 'react'

// Keeps hover highlighting and click-to-pin behavior consistent across findings and evidence.
export function useLinkedSelection({ activeId, setActiveId, pinnedId, setPinnedId }) {
  const localPinnedRef = useRef(null)
  const sharedPin = typeof setPinnedId === 'function'

  useEffect(() => {
    if (!sharedPin && !activeId) localPinnedRef.current = null
  }, [activeId, sharedPin])

  function togglePin(id) {
    if (sharedPin) {
      const nextId = pinnedId === id ? null : id
      setPinnedId(nextId)
      setActiveId(nextId)
      return
    }

    const nextId = localPinnedRef.current === id ? null : id
    localPinnedRef.current = nextId
    setActiveId(nextId)
  }

  function handleHoverStart(id) {
    setActiveId(id)
  }

  function handleHoverEnd(id) {
    const pinned = sharedPin ? pinnedId : localPinnedRef.current
    if (pinned !== id) setActiveId(pinned ?? null)
  }

  return { togglePin, handleHoverStart, handleHoverEnd }
}
