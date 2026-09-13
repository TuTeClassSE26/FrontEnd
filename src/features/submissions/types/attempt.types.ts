import type { AttemptAnswer } from './answer.types'
import type { SessionStatus, SubmitReason } from './antiCheat.types'

export type AttemptStatus = 'in_progress' | 'submitted' | 'expired'

export interface StudentAttempt {
  attemptId: string
  assignmentId: string
  classId: string
  startedAt: string
  expiresAt: string
  status: AttemptStatus
  sessionStatus?: SessionStatus
  submitReason?: SubmitReason | null
  violationCount?: number
  limit?: number
  readOnly?: boolean
  answers: AttemptAnswer[]
  flaggedQuestionIds: string[]
  currentQuestionIndex: number
  submittedAt?: string
}

