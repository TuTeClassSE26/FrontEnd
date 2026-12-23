import type { AssignmentPublicationDraft } from '../types/assignmentPublication.types'

const STORAGE_KEY = 'tuteclass.assignment-publication-drafts'

function readDrafts(): Record<string, AssignmentPublicationDraft> {
  if (typeof window === 'undefined') return {}
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return value as Record<string, AssignmentPublicationDraft>
  } catch {
    return {}
  }
}

function isValidDraft(value: AssignmentPublicationDraft | undefined): value is AssignmentPublicationDraft {
  return Boolean(value
    && typeof value.sessionId === 'string'
    && (value.deadline === null || typeof value.deadline === 'string')
    && (value.durationMinutes === null || (Number.isInteger(value.durationMinutes) && value.durationMinutes > 0)))
}

export function getAssignmentPublicationDraft(jobId: string): AssignmentPublicationDraft | null {
  const draft = readDrafts()[jobId]
  return isValidDraft(draft) ? draft : null
}

export function saveAssignmentPublicationDraft(jobId: string, draft: AssignmentPublicationDraft) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readDrafts(), [jobId]: draft }))
}

export function removeAssignmentPublicationDraft(jobId: string) {
  if (typeof window === 'undefined') return
  const drafts = readDrafts()
  delete drafts[jobId]
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts))
}
