export type TeacherAssignmentViewTab = 'course' | 'session'

export type TeacherAssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED'
export type TeacherAssignmentApiStatus = 'Draft' | 'Published' | 'Closed'

export interface AssignmentLessonSummary {
  lessonId: string
  lessonNumber: number | null
  title: string | null
}

export interface AssignmentSessionSummary {
  sessionId: string
  startDateTime: string
  endDateTime: string
  status: string
  lesson: AssignmentLessonSummary | null
}

export interface TeacherAssignmentLessonResponseDto {
  lessonId: string
  lessonNumber: number | null
  title: string | null
}

export interface TeacherAssignmentSessionResponseDto {
  sessionId: string
  startDateTime: string
  endDateTime: string
  status: string
  lesson: TeacherAssignmentLessonResponseDto | null
}

export interface TeacherAssignmentListItemResponseDto {
  assignmentId: string
  classId: string
  sessionId: string | null
  lessonId: string | null
  title: string
  assignmentType: string | null
  isExam: boolean
  description: string | null
  deadline: string | null
  durationMinutes: number | null
  allowLateSubmission: boolean
  status: TeacherAssignmentApiStatus
  submittedCount: number
  totalStudentCount: number
  needsGradingCount: number
  session: TeacherAssignmentSessionResponseDto | null
  importJobId: string | null
}

export interface TeacherAssignmentSummary {
  assignmentId: string
  classId: string
  lessonId: string | null
  title: string
  assignmentType: string | null
  isExam: boolean
  deadline: string | null
  durationMinutes?: number | null
  allowLateSubmission?: boolean
  description?: string | null
  sessionId?: string | null
  status: TeacherAssignmentStatus
  submittedCount: number
  totalStudentCount: number
  needsGradingCount: number
  session: AssignmentSessionSummary | null
  importJobId: string | null
  mockLifecycle?: 'restored_draft'
}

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
  durationMinutes: number | null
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
  allowViewScore?: boolean
  allStudentsCompleted?: boolean
}

export interface StudentAssignmentListItem extends Assignment, StudentAssignmentState {
  primaryAction: AssignmentPrimaryAction
}
