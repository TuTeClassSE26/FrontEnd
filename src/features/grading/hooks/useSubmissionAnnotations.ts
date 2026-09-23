import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

type Pages = Record<number, SubmissionAnnotation[]>

function clonePages(pages: Pages): Pages {
  return Object.fromEntries(Object.entries(pages).map(([key, items]) => [key, [...items]])) as Pages
}

function emptyPages(pageIndexes: number[]): Pages {
  return Object.fromEntries(pageIndexes.map((pageIndex) => [pageIndex, [] as SubmissionAnnotation[]])) as Pages
}

export function useSubmissionAnnotations(context: Omit<AnnotationContext, 'pageIndex'>, pageCount: number) {
  const keys = useMemo(
    () => Array.from({ length: pageCount }, (_, pageIndex) => pageIndex),
    [pageCount, context.assignmentId, context.attemptId, context.questionId, context.attachmentId],
  )
  const [savedPages, setSavedPages] = useState<Pages>({})
  const [draftPages, setDraftPages] = useState<Pages>({})
  const [history, setHistory] = useState<Record<number, SubmissionAnnotation[][]>>({})
  const [future, setFuture] = useState<Record<number, SubmissionAnnotation[][]>>({})
  const [docHistory, setDocHistory] = useState<Pages[]>([])
  const [docFuture, setDocFuture] = useState<Pages[]>([])
  const revisionRef = useRef(0)

  useEffect(() => {
    let cancelled = false
    setSavedPages({})
    setDraftPages({})
    setHistory({})
    setFuture({})
    setDocHistory([])
    setDocFuture([])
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
        const next: Pages = {}
        for (const layer of snapshot.layers ?? []) {
          const pageIndex = Number.parseInt(layer.layerKey, 10)
          next[Number.isFinite(pageIndex) ? pageIndex : layer.pageIndex] = (layer.annotations ?? []) as SubmissionAnnotation[]
        }
        setSavedPages((current) => ({ ...current, ...next }))
        setDraftPages((current) => ({ ...current, ...next }))
        revisionRef.current = snapshot.revision
      })
      .catch(() => undefined)

    return () => { cancelled = true }
  }, [context.assignmentId, context.attemptId, context.questionId, context.attachmentId])

  useEffect(() => {
    if (keys.length === 0) return
    const ensure = (current: Pages) => {
      let changed = false
      const next = { ...current }
      for (const pageIndex of keys) {
        if (!Object.prototype.hasOwnProperty.call(next, pageIndex)) {
          next[pageIndex] = []
          changed = true
        }
      }
      return changed ? next : current
    }
    setSavedPages(ensure)
    setDraftPages(ensure)
  }, [keys])

  const edit = useCallback((pageIndex: number, next: SubmissionAnnotation[]) => {
    setDraftPages((current) => {
      const previous = current[pageIndex] ?? []
      setHistory((value) => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), previous] }))
      setFuture((value) => ({ ...value, [pageIndex]: [] }))
      setDocFuture([])
      return { ...current, [pageIndex]: next }
    })
  }, [])

  const undo = (pageIndex: number) => {
    const snapshot = docHistory.at(-1)
    if (snapshot) {
      setDocFuture((value) => [...value, clonePages(draftPages)])
      setDocHistory((value) => value.slice(0, -1))
      setDraftPages(snapshot)
      return
    }
    const previous = history[pageIndex]?.at(-1)
    if (!previous) return
    setFuture((value) => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), draftPages[pageIndex] ?? []] }))
    setHistory((value) => ({ ...value, [pageIndex]: value[pageIndex].slice(0, -1) }))
    setDraftPages((value) => ({ ...value, [pageIndex]: previous }))
  }

  const redo = (pageIndex: number) => {
    const snapshot = docFuture.at(-1)
    if (snapshot) {
      setDocHistory((value) => [...value, clonePages(draftPages)])
      setDocFuture((value) => value.slice(0, -1))
      setDraftPages(snapshot)
      return
    }
    const next = future[pageIndex]?.at(-1)
    if (!next) return
    setHistory((value) => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), draftPages[pageIndex] ?? []] }))
    setFuture((value) => ({ ...value, [pageIndex]: value[pageIndex].slice(0, -1) }))
    setDraftPages((value) => ({ ...value, [pageIndex]: next }))
  }

  const clearAll = () => {
    setDocHistory((value) => [...value, clonePages(draftPages)])
    setDocFuture([])
    setDraftPages(emptyPages(keys))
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
    setDocHistory([])
    setDocFuture([])
  }

  const hasChanges = keys.some((pageIndex) => JSON.stringify(savedPages[pageIndex] ?? []) !== JSON.stringify(draftPages[pageIndex] ?? []))
  const hasAny = keys.some((pageIndex) => (draftPages[pageIndex] ?? []).length > 0)
  return {
    pages: draftPages,
    edit,
    undo,
    redo,
    clearAll,
    canUndo: (page: number) => docHistory.length > 0 || Boolean(history[page]?.length),
    canRedo: (page: number) => docFuture.length > 0 || Boolean(future[page]?.length),
    save,
    discard,
    hasChanges,
    hasAny,
  }
}
