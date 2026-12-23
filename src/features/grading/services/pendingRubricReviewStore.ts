import { useSyncExternalStore } from 'react'

interface PendingReview {
  ids: string[]
  open: boolean
}

const STORAGE_PREFIX = 'pending_rubric_review_'
const EMPTY: PendingReview = Object.freeze({ ids: [], open: false }) as PendingReview
const states = new Map<string, PendingReview>()
const listeners = new Set<() => void>()

const keyOf = (assignmentId: string) => assignmentId.trim().toLowerCase()

function load(key: string): PendingReview {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    const ids = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
    return ids.length ? { ids, open: false } : EMPTY
  } catch {
    return EMPTY
  }
}

function read(assignmentId: string): PendingReview {
  const key = keyOf(assignmentId)
  if (!key) return EMPTY
  let state = states.get(key)
  if (!state) {
    state = load(key)
    states.set(key, state)
  }
  return state
}

function write(assignmentId: string, next: PendingReview) {
  const key = keyOf(assignmentId)
  if (!key) return
  states.set(key, next.ids.length || next.open ? next : EMPTY)
  try {
    if (next.ids.length) localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(next.ids))
    else localStorage.removeItem(STORAGE_PREFIX + key)
  } catch {
    // Storage can be unavailable; the in-memory state still works for this session.
  }
  listeners.forEach((listener) => listener())
}

/** Rubrics AI just drafted that the teacher has not reviewed yet; survives closing the modal and reloads. */
export const pendingRubricReviewStore = {
  get: read,
  /** Replaces the pending ids and, when `open`, asks the review dialog to show. */
  set: (assignmentId: string, ids: string[], open = false) =>
    write(assignmentId, { ids: [...new Set(ids)], open: open && ids.length > 0 }),
  setOpen: (assignmentId: string, open: boolean) => {
    const current = read(assignmentId)
    if (current.open === open) return
    write(assignmentId, { ...current, open: open && current.ids.length > 0 })
  },
  remove: (assignmentId: string, ids: string[]) => {
    const current = read(assignmentId)
    const next = current.ids.filter((id) => !ids.includes(id))
    if (next.length === current.ids.length) return
    write(assignmentId, { ids: next, open: current.open && next.length > 0 })
  },
  clear: (assignmentId: string) => write(assignmentId, EMPTY),
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  /** Test helper: forget in-memory state so storage is re-read. */
  resetMemory: () => {
    states.clear()
  },
}

export function usePendingRubricReview(assignmentId: string): PendingReview {
  return useSyncExternalStore(
    pendingRubricReviewStore.subscribe,
    () => pendingRubricReviewStore.get(assignmentId),
    () => EMPTY,
  )
}
