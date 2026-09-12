import { useCallback, useEffect, useMemo, useState } from 'react'
import { readAnnotations, saveAnnotations } from '../services/annotationStorage'
import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

type Pages = Record<number, SubmissionAnnotation[]>

export function useSubmissionAnnotations(context: Omit<AnnotationContext, 'pageIndex'>, pageCount: number) {
  const keys = useMemo(() => Array.from({ length: pageCount }, (_, pageIndex) => ({ ...context, pageIndex })), [context.assignmentId, context.studentId, context.questionId, context.attachmentId, pageCount])
  const [savedPages, setSavedPages] = useState<Pages>({})
  const [draftPages, setDraftPages] = useState<Pages>({})
  const [history, setHistory] = useState<Record<number, SubmissionAnnotation[][]>>({})
  const [future, setFuture] = useState<Record<number, SubmissionAnnotation[][]>>({})
  useEffect(() => {
    const next = Object.fromEntries(keys.map(key => [key.pageIndex, readAnnotations(key)])) as Pages
    setSavedPages(next); setDraftPages(next); setHistory({}); setFuture({})
  }, [keys])
  const edit = useCallback((pageIndex: number, next: SubmissionAnnotation[]) => {
    setDraftPages(current => {
      const previous = current[pageIndex] ?? []
      setHistory(value => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), previous] }))
      setFuture(value => ({ ...value, [pageIndex]: [] }))
      return { ...current, [pageIndex]: next }
    })
  }, [])
  const undo = (pageIndex: number) => { const previous = history[pageIndex]?.at(-1); if (!previous) return; setFuture(value => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), draftPages[pageIndex] ?? []] })); setHistory(value => ({ ...value, [pageIndex]: value[pageIndex].slice(0, -1) })); setDraftPages(value => ({ ...value, [pageIndex]: previous })) }
  const redo = (pageIndex: number) => { const next = future[pageIndex]?.at(-1); if (!next) return; setHistory(value => ({ ...value, [pageIndex]: [...(value[pageIndex] ?? []), draftPages[pageIndex] ?? []] })); setFuture(value => ({ ...value, [pageIndex]: value[pageIndex].slice(0, -1) })); setDraftPages(value => ({ ...value, [pageIndex]: next })) }
  const save = () => { const ok = keys.every(key => saveAnnotations(key, draftPages[key.pageIndex] ?? [])); if (ok) setSavedPages(draftPages); return ok }
  const discard = () => { setDraftPages(savedPages); setHistory({}); setFuture({}) }
  const hasChanges = keys.some(key => JSON.stringify(savedPages[key.pageIndex] ?? []) !== JSON.stringify(draftPages[key.pageIndex] ?? []))
  return { pages: draftPages, edit, undo, redo, canUndo: (page:number) => Boolean(history[page]?.length), canRedo: (page:number) => Boolean(future[page]?.length), save, discard, hasChanges }
}
