import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

type Pages = Record<number, SubmissionAnnotation[]>

export function useSubmissionAnnotations(context: Omit<AnnotationContext, 'pageIndex'>, pageCount: number) {
  const keys = useMemo(
    () => Array.from({ length: pageCount }, (_, pageIndex) => pageIndex),
    [pageCount, context.assignmentId, context.attemptId, context.questionId, context.attachmentId],
  )
  const [savedPages, setSavedPages] = useState<Pages>({})
  const [draftPages, setDraftPages] = useState<Pages>({})
  const [history, setHistory] = useState<Record<number, SubmissionAnnotation[][]>>({})
  const [future, setFuture] = useState<Record<number, SubmissionAnnotation[][]>>({})
  const revisionRef = useRef(0)

  useEffect(() => {
    let cancelled = false
    const empty = Object.fromEntries(keys.map((pageIndex) => [pageIndex, [] as SubmissionAnnotation[]])) as Pages
    setSavedPages(empty)
    setDraftPages(empty)
    setHistory({})
    setFuture({})
    revisionRef.current = 0

    const attemptId = context.attemptId
    if (!attemptId || !context.attachmentId) {
      return () => { cancelled = true }
    }

    void Promise.resolve(
      teacherGradingApi.getAnnotations(context.assignmentId, attemptId, context.questionId, context.attachmentId),
    )
      .then((snapshot) => {
        if (cancelled || !snapshot) return
        const next = { ...empty }
        for (const layer of snapshot.layers ?? []) {
          const pageIndex = Number.parseInt(layer.layerKey, 10)
          next[Number.isFinite(pageIndex) ? pageIndex : layer.pageIndex] = (layer.annotations ?? []) as SubmissionAnnotation[]
        }
        setSavedPages(next)
        setDraftPages(next)
        revisionRef.current = snapshot.revision
      })
      .catch(() => undefined)

    return () => { cancelled = true }
  }, [keys])

  const edit = useCallback((pageIndex: number, next: SubmissionAnnotation[]) => {
    setDraftPages((current) => {
      const previous = current[pageIndex] ?? []
      setHistory((value) => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), previous] }))
      setFuture((value) => ({ ...value, [pageIndex]: [] }))
      return { ...current, [pageIndex]: next }
    })
  }, [])

  const undo = (pageIndex: number) => {
    const previous = history[pageIndex]?.at(-1)
    if (!previous) return
    setFuture((value) => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), draftPages[pageIndex] ?? []] }))
    setHistory((value) => ({ ...value, [pageIndex]: value[pageIndex].slice(0, -1) }))
    setDraftPages((value) => ({ ...value, [pageIndex]: previous }))
  }

  const redo = (pageIndex: number) => {
    const next = future[pageIndex]?.at(-1)
    if (!next) return
    setHistory((value) => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), draftPages[pageIndex] ?? []] }))
    setFuture((value) => ({ ...value, [pageIndex]: value[pageIndex].slice(0, -1) }))
    setDraftPages((value) => ({ ...value, [pageIndex]: next }))
  }

  const save = async () => {
    const attemptId = context.attemptId
    if (!attemptId || !context.attachmentId) {
      setSavedPages(draftPages)
      return true
    }

    try {
      const snapshot = await teacherGradingApi.saveAnnotations(
        context.assignmentId,
        attemptId,
        context.questionId,
        context.attachmentId,
        {
          expectedRevision: revisionRef.current,
          layers: keys.map((pageIndex) => ({
            layerKey: String(pageIndex),
            pageIndex,
            annotations: draftPages[pageIndex] ?? [],
          })),
        },
      )
      setSavedPages(draftPages)
      revisionRef.current = snapshot.revision
      return true
    } catch {
      return false
    }
  }

  const discard = () => {
    setDraftPages(savedPages)
    setHistory({})
    setFuture({})
  }

  const hasChanges = keys.some((pageIndex) => JSON.stringify(savedPages[pageIndex] ?? []) !== JSON.stringify(draftPages[pageIndex] ?? []))
  return {
    pages: draftPages,
    edit,
    undo,
    redo,
    canUndo: (page: number) => Boolean(history[page]?.length),
    canRedo: (page: number) => Boolean(future[page]?.length),
    save,
    discard,
    hasChanges,
  }
}
