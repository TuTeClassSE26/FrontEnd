export type AssignmentViewTab = 'course' | 'session'

export type TeacherAssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED'

export interface AssignmentLessonSummary {
  lessonId: string
  lessonNumber: number
  title: string
  startsAt: string | null
  status: 'UPCOMING' | 'TAUGHT' | 'FUTURE'
}

export interface TeacherAssignmentSummary {
  assignmentId: string
  classId: string
  lessonId: string | null
  title: string
  assignmentType: string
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
  lesson: AssignmentLessonSummary | null
}
