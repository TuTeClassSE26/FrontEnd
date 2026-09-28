import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

type Pages = Record<number, SubmissionAnnotation[]>
type Files = Record<string, Pages>

function cloneFiles(files: Files): Files {
  return Object.fromEntries(
    Object.entries(files).map(([attachmentId, pages]) => [
      attachmentId,
      Object.fromEntries(Object.entries(pages).map(([page, items]) => [page, [...items]])),
    ]),
  ) as Files
}

function emptyPages(pageCount: number): Pages {
  return Object.fromEntries(Array.from({ length: Math.max(pageCount, 1) }, (_, pageIndex) => [pageIndex, [] as SubmissionAnnotation[]])) as Pages
}

function pageOf(layerKey: string, pageIndex: number) {
  const parsed = Number.parseInt(layerKey, 10)
  return Number.isFinite(parsed) ? parsed : pageIndex
}

export function useMultiAttachmentAnnotations(
  context: Omit<AnnotationContext, 'attachmentId' | 'pageIndex'>,
  attachments: Array<{ attachmentId: string; pageCount: number }>,
  enabled: boolean,
) {
  const idsKey = attachments.map((item) => `${item.attachmentId}:${item.pageCount}`).join('|')
  const filesMeta = useMemo(() => attachments, [idsKey])
  const [saved, setSaved] = useState<Files>({})
  const [draft, setDraft] = useState<Files>({})
  const [history, setHistory] = useState<Record<string, Record<number, SubmissionAnnotation[][]>>>({})
  const [future, setFuture] = useState<Record<string, Record<number, SubmissionAnnotation[][]>>>({})
  const [docHistory, setDocHistory] = useState<Files[]>([])
  const [docFuture, setDocFuture] = useState<Files[]>([])
  const revisionRef = useRef<Record<string, number>>({})

  useEffect(() => {
    let cancelled = false
    const empty = Object.fromEntries(filesMeta.map((item) => [item.attachmentId, emptyPages(item.pageCount)])) as Files
    setSaved(empty)
    setDraft(empty)
    setHistory({})
    setFuture({})
    setDocHistory([])
    setDocFuture([])
    revisionRef.current = Object.fromEntries(filesMeta.map((item) => [item.attachmentId, 0]))

    const attemptId = context.attemptId
    if (!enabled || !attemptId || !context.assignmentId || !context.questionId || filesMeta.length === 0) {
      return () => { cancelled = true }
    }

    void Promise.all(filesMeta.map(async (item) => {
      const snapshot = await teacherGradingApi.getAnnotations(
        context.assignmentId,
        attemptId,
        context.questionId,
        item.attachmentId,
      )
      return { item, snapshot }
    }))
      .then((results) => {
        if (cancelled) return
        const next = { ...empty }
        const revisions: Record<string, number> = { ...revisionRef.current }
        for (const { item, snapshot } of results) {
          const pages = { ...emptyPages(item.pageCount) }
          for (const layer of snapshot.layers ?? []) {
            pages[pageOf(layer.layerKey, layer.pageIndex)] = (layer.annotations ?? []) as SubmissionAnnotation[]
          }
          next[item.attachmentId] = pages
          revisions[item.attachmentId] = snapshot.revision
        }
        setSaved(next)
        setDraft(next)
        revisionRef.current = revisions
      })
      .catch(() => undefined)

    return () => { cancelled = true }
  }, [enabled, context.assignmentId, context.attemptId, context.questionId, idsKey])

  const edit = useCallback((attachmentId: string, pageIndex: number, next: SubmissionAnnotation[]) => {
    setDraft((current) => {
      const previous = current[attachmentId]?.[pageIndex] ?? []
      setHistory((value) => ({
        ...value,
        [attachmentId]: {
          ...(value[attachmentId] ?? {}),
          [pageIndex]: [...(value[attachmentId]?.[pageIndex] ?? []), previous],
        },
      }))
      setFuture((value) => ({
        ...value,
        [attachmentId]: { ...(value[attachmentId] ?? {}), [pageIndex]: [] },
      }))
      setDocFuture([])
      return {
        ...current,
        [attachmentId]: { ...(current[attachmentId] ?? {}), [pageIndex]: next },
      }
    })
  }, [])

  const undo = (attachmentId: string, pageIndex: number) => {
    const snapshot = docHistory.at(-1)
    if (snapshot) {
      setDocFuture((value) => [...value, cloneFiles(draft)])
      setDocHistory((value) => value.slice(0, -1))
      setDraft(snapshot)
      return
    }
    const previous = history[attachmentId]?.[pageIndex]?.at(-1)
    if (!previous) return
    setFuture((value) => ({
      ...value,
      [attachmentId]: {
        ...(value[attachmentId] ?? {}),
        [pageIndex]: [...(value[attachmentId]?.[pageIndex] ?? []), draft[attachmentId]?.[pageIndex] ?? []],
      },
    }))
    setHistory((value) => ({
      ...value,
      [attachmentId]: {
        ...(value[attachmentId] ?? {}),
        [pageIndex]: (value[attachmentId]?.[pageIndex] ?? []).slice(0, -1),
      },
    }))
    setDraft((value) => ({
      ...value,
      [attachmentId]: { ...(value[attachmentId] ?? {}), [pageIndex]: previous },
    }))
  }

  const redo = (attachmentId: string, pageIndex: number) => {
    const snapshot = docFuture.at(-1)
    if (snapshot) {
      setDocHistory((value) => [...value, cloneFiles(draft)])
      setDocFuture((value) => value.slice(0, -1))
      setDraft(snapshot)
      return
    }
    const next = future[attachmentId]?.[pageIndex]?.at(-1)
    if (!next) return
    setHistory((value) => ({
      ...value,
      [attachmentId]: {
        ...(value[attachmentId] ?? {}),
        [pageIndex]: [...(value[attachmentId]?.[pageIndex] ?? []), draft[attachmentId]?.[pageIndex] ?? []],
      },
    }))
    setFuture((value) => ({
      ...value,
      [attachmentId]: {
        ...(value[attachmentId] ?? {}),
        [pageIndex]: (value[attachmentId]?.[pageIndex] ?? []).slice(0, -1),
      },
    }))
    setDraft((value) => ({
      ...value,
      [attachmentId]: { ...(value[attachmentId] ?? {}), [pageIndex]: next },
    }))
  }

  const save = async () => {
    const attemptId = context.attemptId
    if (!attemptId) {
      setSaved(draft)
      return true
    }

    try {
      for (const item of filesMeta) {
        const pages = draft[item.attachmentId] ?? emptyPages(item.pageCount)
        const pageCount = Math.max(item.pageCount, 1)
        const dirty = Array.from({ length: pageCount }, (_, pageIndex) => pageIndex).some(
          (pageIndex) => JSON.stringify(saved[item.attachmentId]?.[pageIndex] ?? []) !== JSON.stringify(pages[pageIndex] ?? []),
        )
        if (!dirty) continue
        const snapshot = await teacherGradingApi.saveAnnotations(
          context.assignmentId,
          attemptId,
          context.questionId,
          item.attachmentId,
          {
            expectedRevision: revisionRef.current[item.attachmentId] ?? 0,
            layers: Object.keys(pages).map((key) => {
              const pageIndex = Number(key)
              return { layerKey: key, pageIndex, annotations: pages[pageIndex] ?? [] }
            }),
          },
        )
        revisionRef.current[item.attachmentId] = snapshot.revision
      }
      setSaved(draft)
      return true
    } catch {
      return false
    }
  }

  const discard = () => {
    setDraft(saved)
    setHistory({})
    setFuture({})
    setDocHistory([])
    setDocFuture([])
  }

  const clearAll = () => {
    setDocHistory((value) => [...value, cloneFiles(draft)])
    setDocFuture([])
    setDraft(Object.fromEntries(filesMeta.map((item) => [item.attachmentId, emptyPages(item.pageCount)])) as Files)
  }

  const hasChanges = filesMeta.some((item) => {
    const pageCount = Math.max(item.pageCount, 1)
    return Array.from({ length: pageCount }, (_, pageIndex) => pageIndex).some(
      (pageIndex) => JSON.stringify(saved[item.attachmentId]?.[pageIndex] ?? []) !== JSON.stringify(draft[item.attachmentId]?.[pageIndex] ?? []),
    )
  })

  const hasAny = filesMeta.some((item) => {
    const pageCount = Math.max(item.pageCount, 1)
    return Array.from({ length: pageCount }, (_, pageIndex) => pageIndex).some(
      (pageIndex) => (draft[item.attachmentId]?.[pageIndex] ?? []).length > 0,
    )
  })

  return {
    pagesOf: (attachmentId: string) => draft[attachmentId] ?? {},
    edit,
    undo,
    redo,
    clearAll,
    canUndo: (attachmentId: string, pageIndex: number) => docHistory.length > 0 || Boolean(history[attachmentId]?.[pageIndex]?.length),
    canRedo: (attachmentId: string, pageIndex: number) => docFuture.length > 0 || Boolean(future[attachmentId]?.[pageIndex]?.length),
    save,
    discard,
    hasChanges,
    hasAny,
  }
}
