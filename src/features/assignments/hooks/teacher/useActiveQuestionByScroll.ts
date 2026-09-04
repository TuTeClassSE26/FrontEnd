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
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = (entry.target as HTMLElement).dataset.questionId
        if (!id) return
        if (entry.isIntersecting) visibleRef.current.add(id)
        else visibleRef.current.delete(id)
      })
      if (visibleRef.current.has(activeIdRef.current)) return
      const next = questionIds.find((id) => visibleRef.current.has(id))
      if (next) {
        activeIdRef.current = next
        onActiveChangeRef.current(next)
      }
    }, { root, threshold: 0 })
    elementsRef.current.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [questionIds])

  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    const onScroll = () => {
      if (root.scrollHeight <= root.clientHeight) return
      const boundaryId = root.scrollTop <= 2
        ? questionIds[0]
        : root.scrollTop + root.clientHeight >= root.scrollHeight - 2 ? questionIds.at(-1) : undefined
      if (boundaryId) {
        activeIdRef.current = boundaryId
        onActiveChangeRef.current(boundaryId)
      }
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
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
