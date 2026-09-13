export type AssignmentGradingStudentStatus = 'needs_grading' | 'late' | 'graded'

export interface AssignmentGradingQuestion {
  questionId: string
  type: 'multiple_choice' | 'essay'
  content: string
  score: number
  options?: Array<{ label: string; content: string }>
  correctOptionLabel?: string
}

export interface AssignmentGradingAnswer {
  questionId: string
  selectedOptionLabel?: string
  text?: string
  imageUrls?: string[]
  attachments?: import('@/features/grading').SubmissionAttachment[]
  score: number | null
  comment: string
}

export interface AssignmentGradingStudent {
  studentId: string
  attemptId?: string
  name: string
  initials: string
  color: string
  submittedAt: string
  status: AssignmentGradingStudentStatus
  generalComment: string
  answers: AssignmentGradingAnswer[]
  violationCount?: number
}

export interface AssignmentGradingMockData {
  assignmentId: string
  title: string
  className: string
  deadline: string
  totalScore: number
  questions: AssignmentGradingQuestion[]
  students: AssignmentGradingStudent[]
}
