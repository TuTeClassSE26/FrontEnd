
const normalizeId = (id: string) => id.trim().toLowerCase()
const PENDING_PREFIX = 'batch_rubric_pending_'
const JOB_PREFIX = 'batch_rubric_job_'
const REQUEST_PREFIX = 'batch_rubric_request_'
const COMPLETED_PREFIX = 'batch_rubric_completed_'
const BASELINE_PREFIX = 'batch_rubric_baseline_'

const listeners = new Set<() => void>()

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

const BATCH_TTL_MS = 5 * 60 * 1000 // 5 minutes max pending time per contract
export function getBatchRubricOperation(scopeId: string) {
  return sessionStorage.getItem(REQUEST_PREFIX + normalizeId(scopeId)) ?? sessionStorage.getItem(PENDING_PREFIX + normalizeId(scopeId))
}

export function markBatchRubricPending(jobOrAssignmentId: string, rubricBaseline?: Record<string, string>) {
  if (!jobOrAssignmentId) return
  try {
    sessionStorage.removeItem(JOB_PREFIX + normalizeId(jobOrAssignmentId))
    sessionStorage.removeItem(BASELINE_PREFIX + normalizeId(jobOrAssignmentId))
    if (rubricBaseline) sessionStorage.setItem(BASELINE_PREFIX + normalizeId(jobOrAssignmentId), JSON.stringify(rubricBaseline))
    sessionStorage.setItem(REQUEST_PREFIX + normalizeId(jobOrAssignmentId), `${Date.now()}:${Math.random()}`)
    sessionStorage.setItem(`${PENDING_PREFIX}${normalizeId(jobOrAssignmentId)}`, Date.now().toString())
    sessionStorage.removeItem(`${COMPLETED_PREFIX}${normalizeId(jobOrAssignmentId)}`)
    notifyListeners()
  } catch {
    // ignore
  }
}

// A missed realtime event may be recovered from changed durable output. Existing
// rubrics alone cannot complete a regeneration request.
export function getBatchRubricProgress(scopeId: string, questions: Array<{ questionId: string; rubric?: unknown }>) {
  try {
    const raw = sessionStorage.getItem(BASELINE_PREFIX + normalizeId(scopeId))
    if (!raw) return 0
    const baseline = JSON.parse(raw) as Record<string, string>
    return Object.keys(baseline).filter(id => {
      const rubric = questions.find(q => normalizeId(q.questionId) === id)?.rubric as RubricShape | undefined
      return Boolean(rubric && (rubric.steps?.length || rubric.methods?.length || rubric.finalAnswer?.trim()))
        && JSON.stringify(rubric) !== baseline[id]
    }).length
  } catch { return 0 }
}

export function reconcileBatchRubricSnapshot(scopeId: string, questions: Array<{ questionId: string; rubric?: unknown }>) {
  if (!isBatchRubricPending(scopeId)) return false
  const operation = getBatchRubricOperation(scopeId)
  const raw = sessionStorage.getItem(BASELINE_PREFIX + normalizeId(scopeId))
  if (!raw) return false
  try {
    const baseline = JSON.parse(raw) as Record<string, string>
    const ids = Object.keys(baseline)
    if (!ids.length) return false
    const completed = ids.every(id => {
      const rubric = questions.find(q => normalizeId(q.questionId) === id)?.rubric as RubricShape | undefined
      return Boolean(rubric && (rubric.steps?.length || rubric.methods?.length || rubric.finalAnswer?.trim()))
        && JSON.stringify(rubric) !== baseline[id]
    })
    if (!completed) return false
    clearBatchRubricPending(scopeId, operation)
    return true
  } catch { return false }
}

export function clearBatchRubricPending(jobOrAssignmentId: string, expectedOperation?: string | null) {
  if (!jobOrAssignmentId) return
  if (expectedOperation !== undefined && getBatchRubricOperation(jobOrAssignmentId) !== expectedOperation) return
  try {
    sessionStorage.removeItem(`${PENDING_PREFIX}${normalizeId(jobOrAssignmentId)}`)
    sessionStorage.setItem(`${COMPLETED_PREFIX}${normalizeId(jobOrAssignmentId)}`, 'true')
    notifyListeners()
  } catch {
    // ignore
  }
}

export function isBatchRubricPending(jobOrAssignmentId?: string | null): boolean {
  if (!jobOrAssignmentId) return false
  try {
    const item = sessionStorage.getItem(`${PENDING_PREFIX}${normalizeId(jobOrAssignmentId)}`)
    if (!item) return false
    const timestamp = parseInt(item, 10)
    if (!isNaN(timestamp)) {
      if (Date.now() - timestamp > BATCH_TTL_MS) {
        sessionStorage.removeItem(`${PENDING_PREFIX}${normalizeId(jobOrAssignmentId)}`)
        queueMicrotask(notifyListeners)
        return false
      }
      return true
    }
    sessionStorage.removeItem(`${PENDING_PREFIX}${normalizeId(jobOrAssignmentId)}`)
    queueMicrotask(notifyListeners)
    return false
  } catch {
    return false
  }
}

export function isBatchRubricCompleted(jobOrAssignmentId?: string | null): boolean {
  if (!jobOrAssignmentId) return false
  try {
    return sessionStorage.getItem(`${COMPLETED_PREFIX}${normalizeId(jobOrAssignmentId)}`) === 'true'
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

export function failBatchRubricPending(id: string, expectedOperation?: string | null) {
  if (!id) return
  if (expectedOperation !== undefined && getBatchRubricOperation(id) !== expectedOperation) return
  sessionStorage.removeItem(PENDING_PREFIX + normalizeId(id))
  sessionStorage.removeItem(COMPLETED_PREFIX + normalizeId(id))
  notifyListeners()
}

if (typeof window !== 'undefined') {
  const expire = () => {
    const keys = Array.from({ length: sessionStorage.length }, (_, i) => sessionStorage.key(i))
    let changed = false
    for (const key of keys) {
      if (!key?.startsWith(PENDING_PREFIX)) continue
      const timestamp = Number(sessionStorage.getItem(key))
      if (!Number.isFinite(timestamp) || Date.now() - timestamp >= BATCH_TTL_MS) {
        sessionStorage.removeItem(key)
        changed = true
      }
    }
    if (changed) notifyListeners()
  }
  const timer = window.setInterval(expire, 10_000)
  expire()
  if (import.meta.hot) import.meta.hot.dispose(() => window.clearInterval(timer))
}
export function setBatchRubricJobId(scopeId: string, batchJobId: string) {
  if (scopeId && batchJobId) sessionStorage.setItem(JOB_PREFIX + normalizeId(scopeId), normalizeId(batchJobId))
}

export function matchesBatchRubricJob(scopeId: string, batchJobId?: string) {
  const expected = sessionStorage.getItem(JOB_PREFIX + normalizeId(scopeId))
  return !expected || !batchJobId || expected === normalizeId(batchJobId)
}

interface RubricShape {
  steps?: unknown[]
  methods?: unknown[]
  finalAnswer?: string
}
