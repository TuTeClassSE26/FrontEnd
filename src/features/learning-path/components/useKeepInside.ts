import { useLayoutEffect, type RefObject } from 'react'

const MARGIN = 8

/** How far (dx, dy) an element has to move to sit fully inside `box`, with a small margin. */
export function overflowOf(el: HTMLElement, box: DOMRect) {
  const rect = el.getBoundingClientRect()
  const dx = Math.max(0, box.left + MARGIN - rect.left) - Math.max(0, rect.right - (box.right - MARGIN))
  const dy = Math.max(0, box.top + MARGIN - rect.top) - Math.max(0, rect.bottom - (box.bottom - MARGIN))
  return { dx, dy, size: Math.abs(dx) + Math.abs(dy) }
}

/** Nudges an absolutely placed element back inside the `.lpm-map` it sits in, now and whenever the map is resized. */
export function useKeepInside(ref: RefObject<HTMLElement | null>, deps: unknown[]) {
  useLayoutEffect(() => {
    const el = ref.current
    const map = el?.closest<HTMLElement>('.lpm-map')
    if (!el || !map) return
    const fit = () => {
      el.style.translate = ''
      const { dx, dy } = overflowOf(el, map.getBoundingClientRect())
      if (dx || dy) el.style.translate = `${dx}px ${dy}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(map)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
