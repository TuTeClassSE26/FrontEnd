import type { AssignmentPrimaryAction, StudentAssignmentStatus } from '../types/assignment.types'
import type { StudentExamAttemptStatus } from '../types/studentExamApi.types'

const statusMap: Record<StudentExamAttemptStatus, StudentAssignmentStatus> = {
  NotStarted: 'not_started',
  InProgress: 'in_progress',
  Submitted: 'submitted',
  Graded: 'graded',
  Expired: 'expired',
}

const actionMap: Record<StudentAssignmentStatus, AssignmentPrimaryAction> = {
  not_started: 'start',
  in_progress: 'continue',
  submitted: 'result',
  graded: 'score',
  expired: 'none',
  locked: 'none',
}

interface ResolveStudentExamActionInput {
  attemptStatus: StudentExamAttemptStatus
  availableFrom: string
  availableUntil: string | null
  hasAttempt?: boolean
  now?: number
}

export function resolveStudentExamAction(input: ResolveStudentExamActionInput) {
  const now = input.now ?? Date.now()
  let status = statusMap[input.attemptStatus]
  if (status === 'not_started' && Date.parse(input.availableFrom) > now) status = 'locked'
  if ((status === 'not_started' || status === 'in_progress') && input.availableUntil && Date.parse(input.availableUntil) < now) {
    status = input.hasAttempt ? 'submitted' : 'expired'
  }

  let primaryAction = actionMap[status]
  if (status === 'expired' && input.hasAttempt) {
    primaryAction = 'result'
  }

  return { status, primaryAction }
}
