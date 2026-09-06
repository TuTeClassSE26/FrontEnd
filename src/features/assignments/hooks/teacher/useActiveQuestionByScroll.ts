import { useCallback, useEffect, useRef, type RefCallback } from 'react'

interface ActiveQuestionByScrollOptions {
  questionIds: string[]
  activeId: string
  onActiveChange: (questionId: string) => void
}

export function useActiveQuestionByScroll({ questionIds, activeId, onActiveChange }: ActiveQuestionByScrollOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const elementsRef = useRef(new Map<string, HTMLElement>())
  const visibleRef = useRef(new Set<string>())
  const activeIdRef = useRef(activeId)
  const onActiveChangeRef = useRef(onActiveChange)

  useEffect(() => { activeIdRef.current = activeId }, [activeId])
  useEffect(() => { onActiveChangeRef.current = onActiveChange }, [onActiveChange])

  useEffect(() => {
    const root = containerRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    visibleRef.current.clear()

    const selectFirstVisibleQuestion = () => {
      if (visibleRef.current.has(activeIdRef.current)) return
      const next = questionIds.find((id) => visibleRef.current.has(id))
      if (!next) return
      activeIdRef.current = next
      onActiveChangeRef.current(next)
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = (entry.target as HTMLElement).dataset.questionId
        if (!id) return
        if (entry.isIntersecting) visibleRef.current.add(id)
        else visibleRef.current.delete(id)
      })
      selectFirstVisibleQuestion()
    }, { root, threshold: 0 })
    elementsRef.current.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [questionIds])

  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    let frameId: number | null = null

    const updateFromGeometry = () => {
      frameId = null
      const rootRect = root.getBoundingClientRect()
      const visible = new Set<string>()

      questionIds.forEach((questionId) => {
        const element = elementsRef.current.get(questionId)
        if (!element) return
        const rect = element.getBoundingClientRect()
        if (rect.bottom > rootRect.top && rect.top < rootRect.bottom) visible.add(questionId)
      })

      visibleRef.current = visible
      if (visible.has(activeIdRef.current)) return
      const next = questionIds.find((questionId) => visible.has(questionId))
      if (!next) return
      activeIdRef.current = next
      onActiveChangeRef.current(next)
    }

    const onScroll = () => {
      if (root.scrollHeight <= root.clientHeight) return
      const boundaryId = root.scrollTop <= 2
        ? questionIds[0]
        : root.scrollTop + root.clientHeight >= root.scrollHeight - 2 ? questionIds.at(-1) : undefined
      if (boundaryId) {
        if (activeIdRef.current !== boundaryId) {
          activeIdRef.current = boundaryId
          onActiveChangeRef.current(boundaryId)
        }
        return
      }

      if (frameId !== null) cancelAnimationFrame(frameId)
      frameId = requestAnimationFrame(updateFromGeometry)
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      root.removeEventListener('scroll', onScroll)
      if (frameId !== null) cancelAnimationFrame(frameId)
    }
  }, [questionIds])

  const registerQuestion = useCallback((questionId: string): RefCallback<HTMLElement> => (element) => {
    if (element) elementsRef.current.set(questionId, element)
    else elementsRef.current.delete(questionId)
  }, [])

  const activateQuestion = useCallback((questionId: string, scroll = false) => {
    if (!questionId) return
    activeIdRef.current = questionId
    visibleRef.current.add(questionId)
    onActiveChangeRef.current(questionId)
    if (scroll) elementsRef.current.get(questionId)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [])

  return { containerRef, registerQuestion, activateQuestion }
}
