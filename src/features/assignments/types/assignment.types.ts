export type AssignmentType = 'session' | 'multiple_choice' | 'essay'
export type AssignmentPublicationStatus = 'scheduled' | 'published' | 'closed' | 'archived'
export type StudentAssignmentStatus = 'not_started' | 'in_progress' | 'submitted' | 'graded' | 'expired' | 'locked'
export type StudentAssignmentFilter = 'all' | 'by_session' | 'multiple_choice' | 'essay' | 'submitted' | 'not_started'
export type StudentAssignmentSort = 'newest' | 'deadline_asc' | 'deadline_desc' | 'title'
export type AssignmentViewTab = 'assigned' | 'grades'
export type AssignmentPrimaryAction = 'start' | 'continue' | 'result' | 'score' | 'none'

export interface Assignment {
  assignmentId: string
  classId: string
  title: string
  description?: string
  type: AssignmentType
  sessionNumber?: number
  topic: string
  deadline: string
  durationMinutes: number
  questionCount: number
  totalScore: number
  createdAt: string
  publicationStatus: AssignmentPublicationStatus
}

export interface StudentAssignmentState {
  assignmentId: string
  status: StudentAssignmentStatus
  attemptId?: string
  submissionId?: string
  startedAt?: string
  submittedAt?: string
  score?: number
  maxScore?: number
}

export interface StudentAssignmentListItem extends Assignment, StudentAssignmentState {
  primaryAction: AssignmentPrimaryAction
}
