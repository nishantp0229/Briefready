import { useEffect, useRef } from 'react'

export default function Cursor() {
  const ref = useRef(null)

  useEffect(() => {
    // Mouse users only. Touch screens keep their normal behaviour.
    if (!window.matchMedia('(pointer: fine)').matches) return
    const root = document.documentElement
    const move = (e) => {
      const cursor = ref.current
      root.classList.add('has-cursor')
      cursor.style.translate = `${e.clientX}px ${e.clientY}px`
      cursor.style.scale = e.target.closest('a, button, label') ? '1.5' : '1'
      cursor.style.opacity = e.target.closest('textarea, input') ? '0' : '1'
    }
    const leave = () => { ref.current.style.opacity = '0' }
    window.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
      root.classList.remove('has-cursor')
    }
  }, [])

  return <div ref={ref} className="cursor" aria-hidden="true" />
}
