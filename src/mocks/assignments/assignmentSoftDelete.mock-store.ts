import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'tuteclass.mock.soft-deleted-assignment-ids'

const listeners = new Set<() => void>()

function readDeletedAssignmentIds() {
  if (typeof window === 'undefined') return new Set<string>()

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    const values: unknown = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(values) ? values.filter((value): value is string => typeof value === 'string') : [])
  } catch {
    return new Set<string>()
  }
}

let deletedAssignmentIds = readDeletedAssignmentIds()

function persist() {
  if (typeof window === 'undefined') return
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...deletedAssignmentIds]))
}

function notify() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return deletedAssignmentIds
}

const getServerSnapshot = () => new Set<string>()

export function useMockDeletedAssignmentIds() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function softDeleteMockAssignment(assignmentId: string) {
  if (deletedAssignmentIds.has(assignmentId)) return
  deletedAssignmentIds = new Set(deletedAssignmentIds).add(assignmentId)
  persist()
  notify()
}

export function restoreMockAssignment(assignmentId: string) {
  if (!deletedAssignmentIds.has(assignmentId)) return
  deletedAssignmentIds = new Set([...deletedAssignmentIds].filter((id) => id !== assignmentId))
  persist()
  notify()
}

export function resetMockDeletedAssignments() {
  deletedAssignmentIds = new Set()
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(STORAGE_KEY)
  notify()
}
