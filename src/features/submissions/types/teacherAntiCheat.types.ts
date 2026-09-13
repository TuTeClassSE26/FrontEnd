import type { ViolationType } from './antiCheat.types'
export interface AntiCheatPage<T> { items: T[]; totalCount: number; page: number; pageSize: number }
export interface TeacherAntiCheatAttempt {
  attemptId: string; studentId: string; studentName: string; violationCount: number; status: string
  startedAt: string; submittedAt: string | null; lastViolationAt: string | null
  countsByType: { type: ViolationType; count: number }[]
}
export interface TeacherViolation {
  id: string; number: number; type: ViolationType; occurredAt: string
  events: { id: string; type: ViolationType; occurredAt: string; clientOccurredAt: string | null }[]
}
