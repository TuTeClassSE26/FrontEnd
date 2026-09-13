import { useCallback, useEffect, useMemo, useState } from 'react'
import { readAnnotations, saveAnnotations } from '../services/annotationStorage'
import type { AnnotationContext, SubmissionAnnotation } from '../types/submissionAnnotation.types'

type Layers = Record<string, SubmissionAnnotation[]>
type HistoryEntry = { key: string; previous: SubmissionAnnotation[] }

export const DOCX_BLOCKS_LAYER = 'blocks'

export function imageLayerKey(sha256: string) {
  return `img:${sha256}`
}

export function useKeyedAnnotations(context: Omit<AnnotationContext, 'pageIndex' | 'layerKey'>, keys: string[]) {
  const slots = useMemo(
    () => keys.map(layerKey => ({ ...context, pageIndex: 0, layerKey })),
    [context.assignmentId, context.attachmentId, context.questionId, context.studentId, keys.join('|')],
  )
  const [saved, setSaved] = useState<Layers>({})
  const [draft, setDraft] = useState<Layers>({})
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [future, setFuture] = useState<HistoryEntry[]>([])

  useEffect(() => {
    const next = Object.fromEntries(slots.map(slot => [slot.layerKey ?? '', readAnnotations(slot)])) as Layers
    setSaved(next)
    setDraft(next)
    setHistory([])
    setFuture([])
  }, [slots])

  const edit = useCallback((key: string, next: SubmissionAnnotation[]) => {
    setDraft(current => {
      const previous = current[key] ?? []
      setHistory(value => [...value, { key, previous }])
      setFuture([])
      return { ...current, [key]: next }
    })
  }, [])

  const undo = () => {
    const entry = history.at(-1)
    if (!entry) return
    setFuture(value => [{ key: entry.key, previous: draft[entry.key] ?? [] }, ...value])
    setHistory(value => value.slice(0, -1))
    setDraft(value => ({ ...value, [entry.key]: entry.previous }))
  }

  const redo = () => {
    const entry = future[0]
    if (!entry) return
    setHistory(value => [...value, { key: entry.key, previous: draft[entry.key] ?? [] }])
    setFuture(value => value.slice(1))
    setDraft(value => ({ ...value, [entry.key]: entry.previous }))
  }

  const save = () => {
    const ok = slots.every(slot => saveAnnotations(slot, draft[slot.layerKey ?? ''] ?? []))
    if (ok) setSaved(draft)
    return ok
  }

  const discard = () => {
    setDraft(saved)
    setHistory([])
    setFuture([])
  }

  const clearAll = () => {
    const next = Object.fromEntries(keys.map(key => [key, [] as SubmissionAnnotation[]])) as Layers
    setDraft(current => {
      setHistory(value => [...value, ...keys.map(key => ({ key, previous: current[key] ?? [] }))])
      setFuture([])
      return next
    })
  }

  const hasChanges = keys.some(key => JSON.stringify(saved[key] ?? []) !== JSON.stringify(draft[key] ?? []))
  const hasAny = keys.some(key => (draft[key] ?? []).length > 0)

  return { layers: draft, edit, undo, redo, save, discard, clearAll, canUndo: history.length > 0, canRedo: future.length > 0, hasChanges, hasAny }
}
