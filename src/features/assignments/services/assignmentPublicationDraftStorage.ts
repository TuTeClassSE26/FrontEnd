import type { AssignmentPublicationFormValue } from '../types/assignmentPublication.types'

const STORAGE_PREFIX = 'tuteclass.assignment-publication-draft.v1.'

function storageKey(jobId: string) {
  return `${STORAGE_PREFIX}${jobId}`
}

function isDraft(value: unknown): value is AssignmentPublicationFormValue {
  if (!value || typeof value !== 'object') return false
  const draft = value as Partial<AssignmentPublicationFormValue>
  return (draft.assignmentType === 'HOMEWORK' || draft.assignmentType === 'EXAM')
    && typeof draft.title === 'string'
    && typeof draft.description === 'string'
    && (draft.sessionId === null || typeof draft.sessionId === 'string')
    && (draft.durationMinutes === null || typeof draft.durationMinutes === 'number')
    && (draft.deadline === null || typeof draft.deadline === 'string')
    && typeof draft.allowLateSubmission === 'boolean'
}

export function getAssignmentPublicationDraft(jobId: string) {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey(jobId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isDraft(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveAssignmentPublicationDraft(jobId: string, value: AssignmentPublicationFormValue) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(storageKey(jobId), JSON.stringify(value))
}

export function removeAssignmentPublicationDraft(jobId: string) {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(storageKey(jobId))
}
