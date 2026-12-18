import { useEffect, useRef, useState } from 'react'

type SubscriptionSection = 'plans' | 'history'

/** Switch panels without scrolling the document or exposing the other panel. */
export function useSubscriptionSectionScroll(dialogOpen: boolean) {
  const ref = useRef<HTMLElement>(null)
  const [section, setSection] = useState<SubscriptionSection>('plans')
  const current = useRef<SubscriptionSection>('plans')
  const lockedUntil = useRef(0)
  const lastWheelAt = useRef(0)
  const nativeScrollAt = useRef(0)

  const showSection = (next: SubscriptionSection) => {
    current.current = next
    setSection(next)
    lockedUntil.current = performance.now() + 650
    ref.current?.querySelectorAll('.subscriptions__history, .subscriptions__stage').forEach(el => { el.scrollTop = 0 })
  }

  useEffect(() => {
    const root = ref.current
    if (!root) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    const resize = () => {
      const top = root.getBoundingClientRect().top
      root.style.setProperty('--subscription-viewport-height', Math.max(0, window.innerHeight - top) + 'px')
    }
    resize()
    window.addEventListener('resize', resize)
    const header = document.querySelector('.teacher-workspace__topbar')
    const observer = new ResizeObserver(resize)
    if (header) observer.observe(header)
    return () => {
      window.removeEventListener('resize', resize)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    const root = ref.current
    if (!root || dialogOpen) return
    let accumulatedDelta = 0
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        !(event.target instanceof Element) || !root.contains(event.target)) return
      const now = performance.now()
      const previous = lastWheelAt.current
      lastWheelAt.current = now
      // Never turn transaction scrolling into navigation, including at either edge.
      if (event.target.closest('.subscriptions__history')) {
        accumulatedDelta = 0
        return
      }
      // A panel taller than the viewport scrolls itself first; only a gesture that starts at its edge switches panels.
      const stage = event.target.closest('.subscriptions__stage')
      if (stage && stage.scrollHeight > stage.clientHeight + 1) {
        const canScroll = event.deltaY > 0 ? stage.scrollTop + stage.clientHeight < stage.scrollHeight - 1 : stage.scrollTop > 0
        if (canScroll) {
          nativeScrollAt.current = now
          accumulatedDelta = 0
          return
        }
        if (now - nativeScrollAt.current < 500) {
          accumulatedDelta = 0
          return
        }
      }
      if (lockedUntil.current && (now < lockedUntil.current || now - previous < 180)) {
        accumulatedDelta = 0
        event.preventDefault()
        return
      }
      lockedUntil.current = 0
      // Normalize mouse line/page units and accumulate a deliberate continuous gesture.
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1)
      if (now - previous > 220 || Math.sign(delta) !== Math.sign(accumulatedDelta)) accumulatedDelta = 0
      const next = event.deltaY > 0 ? 'history' : 'plans'
      if (current.current === next) {
        accumulatedDelta = 0
        return
      }
      event.preventDefault()
      accumulatedDelta += delta
      if (Math.abs(accumulatedDelta) < 240) return
      accumulatedDelta = 0
      showSection(next)
    }
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest('a[href="#subscription-plans"]')
      if (!link || !root.contains(link)) return
      event.preventDefault()
      showSection('plans')
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    root.addEventListener('click', onClick)
    return () => {
      root.removeEventListener('wheel', onWheel)
      root.removeEventListener('click', onClick)
    }
  }, [dialogOpen])

  return { ref, section, showSection }
}
