import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'tuteclass.mock.assignment-lifecycle'
const LEGACY_STORAGE_KEY = 'tuteclass.mock.soft-deleted-assignment-ids'

export type MockAssignmentLifecycle = 'deleted' | 'restored_draft'
type AssignmentLifecycleMap = ReadonlyMap<string, MockAssignmentLifecycle>

const listeners = new Set<() => void>()

function readLifecycles(): Map<string, MockAssignmentLifecycle> {
  if (typeof window === 'undefined') return new Map()
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return new Map(Object.entries(parsed).filter((entry): entry is [string, MockAssignmentLifecycle] => entry[1] === 'deleted' || entry[1] === 'restored_draft'))
    }
    const legacy: unknown = JSON.parse(window.sessionStorage.getItem(LEGACY_STORAGE_KEY) ?? '[]')
    return new Map(Array.isArray(legacy) ? legacy.filter((value): value is string => typeof value === 'string').map((assignmentId) => [assignmentId, 'deleted']) : [])
  } catch {
    return new Map()
  }
}

let lifecycles = readLifecycles()

function persist() {
  if (typeof window === 'undefined') return
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(lifecycles)))
  window.sessionStorage.removeItem(LEGACY_STORAGE_KEY)
}

function update(assignmentId: string, lifecycle: MockAssignmentLifecycle | null) {
  const next = new Map(lifecycles)
  if (lifecycle) next.set(assignmentId, lifecycle)
  else next.delete(assignmentId)
  lifecycles = next
  persist()
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => lifecycles as AssignmentLifecycleMap
const getServerSnapshot = () => new Map() as AssignmentLifecycleMap

export function useMockAssignmentLifecycles() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useMockDeletedAssignmentIds() {
  const current = useMockAssignmentLifecycles()
  return new Set([...current].filter(([, lifecycle]) => lifecycle === 'deleted').map(([assignmentId]) => assignmentId))
}

export function softDeleteMockAssignment(assignmentId: string) {
  update(assignmentId, 'deleted')
}

export function restoreMockAssignment(assignmentId: string) {
  update(assignmentId, 'restored_draft')
}

export function publishRestoredMockAssignment(assignmentId: string) {
  if (lifecycles.get(assignmentId) === 'restored_draft') update(assignmentId, null)
}

export function resetMockDeletedAssignments() {
  lifecycles = new Map()
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(STORAGE_KEY)
    window.sessionStorage.removeItem(LEGACY_STORAGE_KEY)
  }
  listeners.forEach((listener) => listener())
}
