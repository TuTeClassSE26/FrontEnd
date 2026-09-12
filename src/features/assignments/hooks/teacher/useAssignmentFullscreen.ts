import { useEffect, useRef, useState } from 'react'

export function useAssignmentFullscreen() {
  const ref = useRef<HTMLDivElement>(null)
  const [native, setNative] = useState(false)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    const sync = () => setNative(document.fullscreenElement === ref.current)
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false) }
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('fullscreenchange', sync); document.removeEventListener('keydown', escape) }
  }, [])
  const toggle = async () => {
    if (document.fullscreenElement === ref.current) { await document.exitFullscreen(); return }
    if (expanded) { setExpanded(false); return }
    try {
      if (!ref.current?.requestFullscreen) { setExpanded(true); return }
      await ref.current.requestFullscreen()
    } catch { setExpanded(true) }
  }
  return { ref, expanded, isFullscreen: native || expanded, toggle }
}
