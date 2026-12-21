import { useEffect, useRef, useState } from 'react'

type SubscriptionSection = 'plans' | 'history'

/** Switch panels without scrolling the document or exposing the other panel. */
export function useSubscriptionSectionScroll() {
  const ref = useRef<HTMLElement>(null)
  const [section, setSection] = useState<SubscriptionSection>('plans')

  const showSection = (next: SubscriptionSection) => {
    setSection(next)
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
    if (!root) return
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest('a[href="#subscription-plans"]')
      if (!link || !root.contains(link)) return
      event.preventDefault()
      showSection('plans')
    }
    root.addEventListener('click', onClick)
    return () => {
      root.removeEventListener('click', onClick)
    }
  }, [])

  return { ref, section, showSection }
}
