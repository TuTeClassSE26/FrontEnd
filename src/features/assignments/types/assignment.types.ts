export type AssignmentViewTab = 'course' | 'session'

export type TeacherAssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED'
export type TeacherAssignmentApiStatus = 'Draft' | 'Published' | 'Closed'

export interface AssignmentLessonSummary {
  lessonId: string
  lessonNumber: number | null
  title: string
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
  title: string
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
}
