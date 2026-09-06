import type { AttemptAnswer } from './answer.types'

export type AttemptStatus = 'in_progress' | 'submitted' | 'expired'

export interface StudentAttempt {
  attemptId: string
  assignmentId: string
  classId: string
  startedAt: string
  expiresAt: string
  status: AttemptStatus
  answers: AttemptAnswer[]
  flaggedQuestionIds: string[]
  currentQuestionIndex: number
  submittedAt?: string
}
