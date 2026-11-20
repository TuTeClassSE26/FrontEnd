import { subscribeEssayBatchCompleted } from '@/services/realtime/appHubConnection'
import { normalizeAiEvent } from '@/services/realtime/normalizeAiEvent'

const PENDING_PREFIX = 'batch_ai_grading_pending_'
const COMPLETED_PREFIX = 'batch_ai_grading_completed_'
const OPERATION_PREFIX = 'batch_ai_operation_'
const normalizeId = (id: string) => id.trim().toLowerCase()
const listeners = new Set<() => void>()
const notifyListeners = () => listeners.forEach(listener => listener())

interface GradingSnapshot {
  questions: Array<{ questionId: string; type?: string; questionType?: string; hasRubric?: boolean }>
  students: Array<{ studentId: string; answers: Array<{ questionId: string; aiSuggestedScore?: number | null; aiFeedbackJson?: string | null }> }>
}
interface Operation {
  token: string
  startedAt: number
  baseline?: Array<[string, string]>
  expectedTotal?: number
  expectedSubmissions?: number
  jobId?: string
  state: 'pending' | 'completed' | 'failed' | 'unknown'
  error?: string
  events: string[]
}
function readOperation(assignmentId: string): Operation | null {
  try { return JSON.parse(sessionStorage.getItem(OPERATION_PREFIX + normalizeId(assignmentId)) || 'null') }
  catch { return null }
}
function writeOperation(assignmentId: string, operation: Operation) {
  sessionStorage.setItem(OPERATION_PREFIX + normalizeId(assignmentId), JSON.stringify(operation))
}
function matches(operation: Operation | null, token?: string): operation is Operation {
  return Boolean(operation && (!token || operation.token === token))
}
export function getBatchAiGradingAssignmentId(payload: unknown): string | null {
  return normalizeAiEvent(payload).assignmentId ?? null
}
export function getBatchAiGradingError(assignmentId: string) { return readOperation(assignmentId)?.error }
export function expireBatchAiGradingPending(assignmentId: string) {
  if (!isBatchAiGradingPending(assignmentId)) return false
  const operation = readOperation(assignmentId)
  const startedAt = operation?.startedAt ?? Number(sessionStorage.getItem(PENDING_PREFIX + normalizeId(assignmentId)))
  if (!Number.isFinite(startedAt) || Date.now() - startedAt >= 5 * 60_000) {
    if (!operation) writeOperation(assignmentId, { token: 'legacy', startedAt: 0, state: 'unknown', events: [] })
    endOperation(assignmentId, 'unknown', operation?.token)
    return true
  }
  return false
}
export function getBatchAiGradingState(assignmentId: string) {
  return readOperation(assignmentId)?.state
}
export function isBatchAiOperationCurrent(assignmentId: string, token: string) {
  const operation = readOperation(assignmentId)
  return matches(operation, token) && operation.state === 'pending'
}
export function markBatchAiGradingPending(assignmentId: string): string {
  const token = `${Date.now()}:${Math.random()}` // Local request ownership; never sent as a server ID.
  if (!assignmentId) return token
  const id = normalizeId(assignmentId)
  sessionStorage.removeItem('batch_ai_baseline_' + id)
  sessionStorage.setItem(PENDING_PREFIX + id, String(Date.now()))
  sessionStorage.removeItem(COMPLETED_PREFIX + id)
  writeOperation(id, { token, startedAt: Date.now(), state: 'pending', events: [] })
  notifyListeners()
  return token
}
function endOperation(assignmentId: string, state: Operation['state'], token?: string) {
  const operation = readOperation(assignmentId)
  if (token && !matches(operation, token)) return
  const id = normalizeId(assignmentId)
  sessionStorage.removeItem(PENDING_PREFIX + id)
  if (state === 'completed') sessionStorage.setItem(COMPLETED_PREFIX + id, 'true')
  else sessionStorage.removeItem(COMPLETED_PREFIX + id)
  if (operation) writeOperation(id, { ...operation, state })
  notifyListeners()
}
export function clearBatchAiGradingPending(assignmentId: string, token?: string) { endOperation(assignmentId, 'completed', token) }
export function failBatchAiGradingPending(assignmentId: string, token?: string) { endOperation(assignmentId, 'failed', token) }
export function isBatchAiGradingPending(assignmentId?: string | null): boolean {
  if (!assignmentId) return false
  return Boolean(sessionStorage.getItem(PENDING_PREFIX + normalizeId(assignmentId)))
}
export function isBatchAiGradingCompleted(assignmentId?: string | null): boolean {
  if (!assignmentId) return false
  return sessionStorage.getItem(COMPLETED_PREFIX + normalizeId(assignmentId)) === 'true'
}
export function subscribeBatchAiGradingStore(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const fingerprint = (answer?: { aiSuggestedScore?: number | null; aiFeedbackJson?: string | null }) =>
  JSON.stringify([answer?.aiSuggestedScore ?? null, answer?.aiFeedbackJson ?? null])
function evaluationEntries(data: GradingSnapshot) {
  // The server skips essay questions without a usable rubric, so they can never produce a result in this run.
  const questions = data.questions.filter(q => /essay/i.test(q.type ?? q.questionType ?? '') && q.hasRubric !== false)
  return data.students.flatMap(student => questions.map(question => {
    const answer = student.answers.find(a => normalizeId(a.questionId) === normalizeId(question.questionId))
    return {
      key: normalizeId(student.studentId) + ':' + normalizeId(question.questionId),
      value: fingerprint(answer),
      hasEvaluation: answer?.aiSuggestedScore != null || Boolean(answer?.aiFeedbackJson?.trim()),
    }
  }))
}
export function captureBatchAiBaseline(assignmentId: string, data: GradingSnapshot, token?: string) {
  const operation = readOperation(assignmentId)
  if (!matches(operation, token) || operation.state !== 'pending') return
  operation.baseline = evaluationEntries(data).map(entry => [entry.key, entry.value])
  writeOperation(assignmentId, operation)
}
export function acknowledgeBatchAiQueue(assignmentId: string, totalEssayQuestionsQueued: number, token: string, jobId?: string, totalSubmissionsQueued?: number) {
  const operation = readOperation(assignmentId)
  if (!matches(operation, token) || operation.state !== 'pending') return
  operation.expectedTotal = totalEssayQuestionsQueued
  operation.expectedSubmissions = totalSubmissionsQueued
  operation.jobId = jobId ? normalizeId(jobId) : undefined
  writeOperation(assignmentId, operation)
  notifyListeners()
}
export function reconcileBatchAiResults(assignmentId: string, data: GradingSnapshot, token?: string) {
  const operation = readOperation(assignmentId)
  const empty = { completed: 0, total: 0, completedStudents: 0, totalStudents: 0, expired: false }
  if (!matches(operation, token) || operation.state !== 'pending') return empty
  const current = new Map(evaluationEntries(data).map(entry => [entry.key, entry]))
  const baseline = operation.baseline ?? []
  const completed = baseline.filter(([key, before]) => {
    const entry = current.get(key)
    return entry?.hasEvaluation && entry.value !== before
  }).length
  const total = operation.expectedTotal ?? baseline.length
  const byStudent = new Map<string, boolean[]>()
  for (const [key, before] of baseline) {
    const studentId = key.slice(0, key.lastIndexOf(':'))
    const entry = current.get(key)
    const rows = byStudent.get(studentId) ?? []
    rows.push(Boolean(entry?.hasEvaluation && entry.value !== before))
    byStudent.set(studentId, rows)
  }
  const completedStudents = Array.from(byStudent.values()).filter(rows => rows.length > 0 && rows.every(Boolean)).length
  const totalStudents = operation.expectedSubmissions ?? byStudent.size
  const progress = { completed, total, completedStudents, totalStudents }
  // Queue counts establish the expected population. A subset or an unchanged
  // regrade cannot prove current-operation completion with the existing DTOs.
  if (total > 0 && total === baseline.length && completed === total && operation.expectedTotal != null) {
    clearBatchAiGradingPending(assignmentId, operation.token)
    return { ...progress, expired: false }
  }
  const expired = Date.now() - operation.startedAt >= 5 * 60_000
  if (expired) endOperation(assignmentId, 'unknown', operation.token)
  return { ...progress, expired }
}
export function handleBatchAiGradingEvent(assignmentId: string, payload: unknown) {
  const event = normalizeAiEvent(payload)
  const operation = readOperation(assignmentId)
  if (!event.assignmentId || event.assignmentId !== normalizeId(assignmentId) || event.type.includes('RUBRIC')) return { terminal: false, error: undefined }
  if (!operation || operation.state !== 'pending') return { terminal: false, error: undefined }
  const jobId = event.batchJobId ?? event.jobId
  if (operation.jobId && jobId && operation.jobId !== jobId) return { terminal: false, error: undefined }
  if (event.eventId && operation.events.includes(event.eventId)) return { terminal: false, error: undefined }
  if (event.eventId) operation.events = [...operation.events.slice(-99), event.eventId]
  // A matching server operation ID, without any item scope, establishes
  // whole-operation failure. Count-only requests have no such ID guarantee.
  const wholeOperation = Boolean(operation.jobId && jobId === operation.jobId && !event.submissionId && !event.attemptId && !event.questionId)
  const error = event.status === 'FAILED' ? String(event.errorMessage || 'Có bài chấm AI thất bại. Vui lòng kiểm tra và thử lại.') : undefined
  if (error) operation.error = error
  writeOperation(assignmentId, operation)
  if (error && wholeOperation) failBatchAiGradingPending(assignmentId, operation.token)
  else if (error) notifyListeners()
  return { terminal: Boolean(error && wholeOperation), error }
}

// The store owns classification for every subscribed view, including the list.
const unsubscribeRealtime = subscribeEssayBatchCompleted(payload => {
  const assignmentId = getBatchAiGradingAssignmentId(payload)
  if (assignmentId) handleBatchAiGradingEvent(assignmentId, payload)
})
if (typeof window !== 'undefined') {
  const timer = window.setInterval(() => {
    const keys = Array.from({ length: sessionStorage.length }, (_, index) => sessionStorage.key(index))
    for (const key of keys) if (key?.startsWith(PENDING_PREFIX)) expireBatchAiGradingPending(key.slice(PENDING_PREFIX.length))
  }, 10_000)
  if (import.meta.hot) import.meta.hot.dispose(() => { window.clearInterval(timer); unsubscribeRealtime() })
}
