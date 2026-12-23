import { useEffect, useRef, type RefObject } from 'react'

interface WorkspaceQuestionScrollNavOptions {
  scrollRef: RefObject<HTMLElement | null>
  activeIndex: number
  questionCount: number
  onNavigate: (index: number) => void
  enabled?: boolean
  cooldownMs?: number
  /** Re-bind listener when the scroll container remounts (e.g. preview ↔ edit). */
  bindKey?: string | number
}

function canScrollFurther(element: HTMLElement, deltaY: number) {
  if (element.scrollHeight <= element.clientHeight + 1) return false
  if (deltaY > 0) return element.scrollTop + element.clientHeight < element.scrollHeight - 2
  if (deltaY < 0) return element.scrollTop > 2
  return false
}

function nestedScrollBlocksNavigation(target: EventTarget | null, root: HTMLElement, deltaY: number) {
  let node = target instanceof HTMLElement ? target : null
  while (node && node !== root) {
    const style = window.getComputedStyle(node)
    if (/(auto|scroll|overlay)/.test(style.overflowY) && canScrollFurther(node, deltaY)) {
      return true
    }
    node = node.parentElement
  }
  return false
}

export function useWorkspaceQuestionScrollNav({
  scrollRef,
  activeIndex,
  questionCount,
  onNavigate,
  enabled = true,
  cooldownMs = 420,
  bindKey,
}: WorkspaceQuestionScrollNavOptions) {
  const activeIndexRef = useRef(activeIndex)
  const questionCountRef = useRef(questionCount)
  const onNavigateRef = useRef(onNavigate)
  const coolingDownRef = useRef(false)

  useEffect(() => { activeIndexRef.current = activeIndex }, [activeIndex])
  useEffect(() => { questionCountRef.current = questionCount }, [questionCount])
  useEffect(() => { onNavigateRef.current = onNavigate }, [onNavigate])

  useEffect(() => {
    const root = scrollRef.current
    if (!root || !enabled) return

    root.scrollTop = 0

    const onWheel = (event: WheelEvent) => {
      if (!event.deltaY || coolingDownRef.current) return
      if (nestedScrollBlocksNavigation(event.target, root, event.deltaY)) return

      // Prefer scrolling the pane itself; only change question at the edges.
      // Short content (no overflow) still switches questions on wheel, as before.
      if (canScrollFurther(root, event.deltaY)) return

      const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 2
      const atTop = root.scrollTop <= 2
      const index = activeIndexRef.current
      const count = questionCountRef.current

      if (event.deltaY > 0 && atBottom && index < count - 1) {
        event.preventDefault()
        coolingDownRef.current = true
        onNavigateRef.current(index + 1)
        window.setTimeout(() => { coolingDownRef.current = false }, cooldownMs)
        return
      }

      if (event.deltaY < 0 && atTop && index > 0) {
        event.preventDefault()
        coolingDownRef.current = true
        onNavigateRef.current(index - 1)
        window.setTimeout(() => { coolingDownRef.current = false }, cooldownMs)
      }
    }

    root.addEventListener('wheel', onWheel, { passive: false })
    return () => root.removeEventListener('wheel', onWheel)
  }, [bindKey, cooldownMs, enabled, scrollRef, activeIndex])
}
