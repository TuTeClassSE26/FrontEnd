import { subscribeEssayBatchCompleted } from '@/shared/services/realtime/appHubConnection'

const PENDING_PREFIX = 'batch_ai_grading_pending_'
const COMPLETED_PREFIX = 'batch_ai_grading_completed_'

const listeners = new Set<() => void>()

export function getBatchAiGradingAssignmentId(payload: unknown): string | null {
  const raw = payload as any
  const data = raw?.data ?? raw?.Data ?? raw
  return data?.assignmentId
    || data?.assignment_id
    || data?.AssignmentId
    || data?.assignmentID
    || data?.AssignmentID
    || raw?.assignmentId
    || raw?.assignment_id
    || raw?.AssignmentId
    || null
}

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

export function markBatchAiGradingPending(assignmentId: string) {
  if (!assignmentId) return
  try {
    sessionStorage.setItem(`${PENDING_PREFIX}${assignmentId}`, 'true')
    sessionStorage.removeItem(`${COMPLETED_PREFIX}${assignmentId}`)
    notifyListeners()
  } catch {
    // ignore storage failures
  }
}

export function clearBatchAiGradingPending(assignmentId: string) {
  if (!assignmentId) return
  try {
    sessionStorage.removeItem(`${PENDING_PREFIX}${assignmentId}`)
    sessionStorage.setItem(`${COMPLETED_PREFIX}${assignmentId}`, 'true')
    notifyListeners()
  } catch {
    // ignore storage failures
  }
}

export function failBatchAiGradingPending(assignmentId: string) {
  if (!assignmentId) return
  try {
    sessionStorage.removeItem(`${PENDING_PREFIX}${assignmentId}`)
    notifyListeners()
  } catch {
    // ignore storage failures
  }
}

export function isBatchAiGradingPending(assignmentId?: string | null): boolean {
  if (!assignmentId) return false
  try {
    return sessionStorage.getItem(`${PENDING_PREFIX}${assignmentId}`) === 'true'
  } catch {
    return false
  }
}

export function isBatchAiGradingCompleted(assignmentId?: string | null): boolean {
  if (!assignmentId) return false
  try {
    return sessionStorage.getItem(`${COMPLETED_PREFIX}${assignmentId}`) === 'true'
  } catch {
    return false
  }
}

export function subscribeBatchAiGradingStore(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

if (typeof window !== 'undefined') {
  subscribeEssayBatchCompleted((payload) => {
    const assignmentId = getBatchAiGradingAssignmentId(payload)
    if (assignmentId) clearBatchAiGradingPending(assignmentId)
  })
}
