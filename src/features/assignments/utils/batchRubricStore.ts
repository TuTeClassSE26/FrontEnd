import { subscribeRubricBatchCompleted } from '@/shared/services/realtime/appHubConnection'

const PENDING_PREFIX = 'batch_rubric_pending_'
const COMPLETED_PREFIX = 'batch_rubric_completed_'

const listeners = new Set<() => void>()

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

export function markBatchRubricPending(jobOrAssignmentId: string) {
  if (!jobOrAssignmentId) return
  try {
    sessionStorage.setItem(`${PENDING_PREFIX}${jobOrAssignmentId}`, 'true')
    sessionStorage.removeItem(`${COMPLETED_PREFIX}${jobOrAssignmentId}`)
    notifyListeners()
  } catch {
    // ignore
  }
}

export function clearBatchRubricPending(jobOrAssignmentId: string) {
  if (!jobOrAssignmentId) return
  try {
    sessionStorage.removeItem(`${PENDING_PREFIX}${jobOrAssignmentId}`)
    sessionStorage.setItem(`${COMPLETED_PREFIX}${jobOrAssignmentId}`, 'true')
    notifyListeners()
  } catch {
    // ignore
  }
}

export function isBatchRubricPending(jobOrAssignmentId?: string | null): boolean {
  if (!jobOrAssignmentId) return false
  try {
    return sessionStorage.getItem(`${PENDING_PREFIX}${jobOrAssignmentId}`) === 'true'
  } catch {
    return false
  }
}

export function isBatchRubricCompleted(jobOrAssignmentId?: string | null): boolean {
  if (!jobOrAssignmentId) return false
  try {
    return sessionStorage.getItem(`${COMPLETED_PREFIX}${jobOrAssignmentId}`) === 'true'
  } catch {
    return false
  }
}

export function subscribeBatchRubricStore(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Global SignalR listener setup to clear pending status when batch completes
if (typeof window !== 'undefined') {
  subscribeRubricBatchCompleted((payload) => {
    const pJobId = payload.jobId || (payload as any).job_id || (payload as any).JobId
    const pAssignmentId = payload.assignmentId || (payload as any).assignment_id || (payload as any).AssignmentId
    if (pJobId) clearBatchRubricPending(pJobId)
    if (pAssignmentId) clearBatchRubricPending(pAssignmentId)
  })
}
