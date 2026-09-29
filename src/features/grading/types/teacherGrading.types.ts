import type { SubmissionAttachment } from './submissionAnnotation.types'

export type TeacherGradingStudentStatus = 'needs_grading' | 'late' | 'graded'

export interface TeacherGradingQuestion {
  questionId: string
  type: 'multiple_choice' | 'essay'
  content: string
  score: number
  options?: Array<{ label: string; content: string }>
  correctOptionLabel?: string
}

export interface TeacherGradingAnswer {
  questionId: string
  selectedOptionLabel?: string
  text?: string
  imageUrls?: string[]
  attachments?: SubmissionAttachment[]
  score: number | null
  comment: string
}

export interface TeacherGradingStudent {
  studentId: string
  attemptId?: string
  name: string
  initials: string
  color: string
  submittedAt: string
  status: TeacherGradingStudentStatus
  generalComment: string
  answers: TeacherGradingAnswer[]
  violationCount?: number
  finalScore: number | null
  subtotal: number
  mcqEarned: number
  mcqMax: number
  essayEarned: number
  essayMax: number
  pendingEssayCount: number
  version?: string
  saveState?: 'idle' | 'saving' | 'saved' | 'error'
}

export interface TeacherGradingViewData {
  assignmentId: string
  title: string
  className: string
  deadline: string | null
  totalScore: number
  importJobId?: string | null
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  questions: TeacherGradingQuestion[]
  students: TeacherGradingStudent[]
}

/** @deprecated Use TeacherGradingViewData */
export type AssignmentGradingMockData = TeacherGradingViewData
export type AssignmentGradingStudent = TeacherGradingStudent
export type AssignmentGradingQuestion = TeacherGradingQuestion
export type AssignmentGradingAnswer = TeacherGradingAnswer
export type AssignmentGradingStudentStatus = TeacherGradingStudentStatus

export interface TeacherGradingAttachmentResponse {
  attachmentId: string
  fileName: string
  originalName: string
  contentType: string
  kind: string
  url: string
  previewUrl?: string | null
  pageCount: number
}

export interface TeacherGradingAnswerResponse {
  questionId: string
  selectedOptionId?: string | null
  selectedOptionLabel?: string | null
  answerText?: string | null
  score?: number | null
  comment?: string | null
  attachments: TeacherGradingAttachmentResponse[]
}

export interface TeacherGradingStudentResponse {
  studentId: string
  attemptId: string
  name: string
  status: string
  submittedAt?: string | null
  generalComment?: string | null
  answers: TeacherGradingAnswerResponse[]
  finalScore?: number | null
  subtotal?: number
  mcqEarned?: number
  mcqMax?: number
  essayEarned?: number
  essayMax?: number
  pendingEssayCount?: number
  version?: string
}

export interface TeacherGradingOptionResponse {
  optionId: string
  label: string
  content: string
  isCorrect: boolean
  orderIndex: number
}

export interface TeacherGradingQuestionResponse {
  questionId: string
  questionType: string
  content: string
  score: number
  options: TeacherGradingOptionResponse[]
  correctOptionLabel?: string | null
}

export interface TeacherAssignmentGradingResponse {
  assignmentId: string
  classId: string
  title: string
  className: string
  deadline?: string | null
  totalScore: number
  importJobId?: string | null
  questions: TeacherGradingQuestionResponse[]
  students: TeacherGradingStudentResponse[]
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
}

export interface SaveTeacherAttemptGradesRequest {
  generalComment?: string | null
  questionGrades: Array<{ questionId: string; score: number | null; comment?: string | null }>
  expectedVersion?: string | null
}

export interface TeacherAttemptGradeResultResponse {
  attemptId: string
  status: string
  score: number | null
  totalScore: number
  subtotal?: number
  pendingEssayCount?: number
  version?: string
  generalComment?: string | null
  answers?: TeacherGradingAnswerResponse[] | null
}
