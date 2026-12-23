import { useEffect, useState } from 'react'
import './scroll-aware-header.css'

const DIRECTION_THRESHOLD = 12

export function useScrollAwareHeader(routeKey: string) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let lastY = Math.max(0, window.scrollY)
    let distance = 0
    let direction = 0
    let frame = 0

    setHidden(false)

    function update() {
      frame = 0
      const currentY = Math.max(0, window.scrollY)
      const delta = currentY - lastY
      lastY = currentY

      if (currentY <= 64) {
        distance = 0
        direction = 0
        setHidden(false)
        return
      }

      const nextDirection = Math.sign(delta)
      if (!nextDirection) return
      distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta)
      direction = nextDirection
      if (distance < DIRECTION_THRESHOLD) return

      setHidden(nextDirection > 0)
      distance = 0
    }

    function onScroll() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [routeKey])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.appHeaderHidden = String(hidden)
    return () => { delete root.dataset.appHeaderHidden }
  }, [hidden])

  return hidden
}

