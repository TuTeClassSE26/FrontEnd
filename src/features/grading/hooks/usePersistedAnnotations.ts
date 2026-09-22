import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { teacherGradingApi } from '../api/teacherGrading.api'
import type { AttemptAnnotationLayerDto } from '../api/teacherGrading.api'
import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

type Layers = Record<string, SubmissionAnnotation[]>

function pageIndexOf(layerKey: string) {
  const parsed = Number.parseInt(layerKey, 10)
  return Number.isFinite(parsed) ? parsed : 0
}

export function usePersistedAnnotations(
  context: Omit<AnnotationContext, 'pageIndex' | 'layerKey'>,
  layerKeys: string[],
) {
  const keys = useMemo(() => layerKeys, [layerKeys.join('|')])
  const [saved, setSaved] = useState<Layers>({})
  const [draft, setDraft] = useState<Layers>({})
  const [revision, setRevision] = useState(0)
  const [history, setHistory] = useState<Array<{ key: string; previous: SubmissionAnnotation[] }>>([])
  const [future, setFuture] = useState<Array<{ key: string; previous: SubmissionAnnotation[] }>>([])
  const revisionRef = useRef(0)

  useEffect(() => {
    let cancelled = false
    const empty = Object.fromEntries(keys.map((key) => [key, [] as SubmissionAnnotation[]])) as Layers
    setSaved(empty)
    setDraft(empty)
    setHistory([])
    setFuture([])
    setRevision(0)
    revisionRef.current = 0

    const attemptId = context.attemptId
    if (!attemptId || !context.attachmentId || !context.assignmentId || !context.questionId) {
      return () => { cancelled = true }
    }

    void Promise.resolve(
      teacherGradingApi.getAnnotations(context.assignmentId, attemptId, context.questionId, context.attachmentId),
    )
      .then((snapshot) => {
        if (cancelled || !snapshot) return
        const next = { ...empty }
        for (const layer of snapshot.layers ?? []) {
          next[layer.layerKey] = (layer.annotations ?? []) as SubmissionAnnotation[]
        }
        setSaved(next)
        setDraft(next)
        setRevision(snapshot.revision)
        revisionRef.current = snapshot.revision
      })
      .catch(() => {
        if (cancelled) return
        setSaved(empty)
        setDraft(empty)
      })

    return () => { cancelled = true }
  }, [context.assignmentId, context.attemptId, context.attachmentId, context.questionId, keys.join('|')])

  const edit = useCallback((key: string, next: SubmissionAnnotation[]) => {
    setDraft((current) => {
      const previous = current[key] ?? []
      setHistory((value) => [...value, { key, previous }])
      setFuture([])
      return { ...current, [key]: next }
    })
  }, [])

  const undo = () => {
    const entry = history.at(-1)
    if (!entry) return
    setFuture((value) => [{ key: entry.key, previous: draft[entry.key] ?? [] }, ...value])
    setHistory((value) => value.slice(0, -1))
    setDraft((value) => ({ ...value, [entry.key]: entry.previous }))
  }

  const redo = () => {
    const entry = future[0]
    if (!entry) return
    setHistory((value) => [...value, { key: entry.key, previous: draft[entry.key] ?? [] }])
    setFuture((value) => value.slice(1))
    setDraft((value) => ({ ...value, [entry.key]: entry.previous }))
  }

  const discard = () => {
    setDraft(saved)
    setHistory([])
    setFuture([])
  }

  const clearAll = () => {
    const next = Object.fromEntries(keys.map((key) => [key, [] as SubmissionAnnotation[]])) as Layers
    setDraft((current) => {
      setHistory((value) => [...value, ...keys.map((key) => ({ key, previous: current[key] ?? [] }))])
      setFuture([])
      return next
    })
  }

  const save = async () => {
    const attemptId = context.attemptId
    if (!attemptId || !context.attachmentId) {
      setSaved(draft)
      return true
    }

    const layers: AttemptAnnotationLayerDto[] = keys.map((layerKey) => ({
      layerKey,
      pageIndex: pageIndexOf(layerKey),
      annotations: draft[layerKey] ?? [],
    }))

    try {
      const snapshot = await teacherGradingApi.saveAnnotations(
        context.assignmentId,
        attemptId,
        context.questionId,
        context.attachmentId,
        { expectedRevision: revisionRef.current, layers },
      )
      setSaved(draft)
      setRevision(snapshot.revision)
      revisionRef.current = snapshot.revision
      return true
    } catch {
      return false
    }
  }

  const hasChanges = keys.some((key) => JSON.stringify(saved[key] ?? []) !== JSON.stringify(draft[key] ?? []))
  const hasAny = keys.some((key) => (draft[key] ?? []).length > 0)

  return {
    layers: draft,
    edit,
    undo,
    redo,
    discard,
    clearAll,
    save,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
    hasChanges,
    hasAny,
    revision,
  }
}
