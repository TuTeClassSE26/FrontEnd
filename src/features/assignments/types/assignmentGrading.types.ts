import type { PublishedStemVisual } from '@/shared/types/publishedStemVisual.types'
import type { SingleQuestionEvaluationResult } from '@/features/grading'

export type AssignmentGradingStudentStatus = 'needs_grading' | 'late' | 'graded'

export interface AssignmentGradingQuestion {
  questionId: string
  type: 'multiple_choice' | 'essay'
  content: string
  score: number
  options?: Array<{ label: string; content: string }>
  correctOptionLabel?: string
  hasRubric?: boolean
  visual?: PublishedStemVisual | null
}

export interface AssignmentGradingAnswer {
  questionId: string
  selectedOptionLabel?: string
  text?: string
  imageUrls?: string[]
  attachments?: import('@/features/grading').SubmissionAttachment[]
  score: number | null
  comment: string
  aiSuggestedScore?: number | null
  gradingStatus?: string | null
  gradedBy?: string | null
  aiFeedbackJson?: string | null
  aiResult?: SingleQuestionEvaluationResult | null
  /** When true, confirm stamps AI_DETECTED taxonomy errors as TEACHER_VERIFIED. */
  confirmErrorClassifications?: boolean
  /** Teacher error intents / draft JSON for confirm merge (BE derives verificationStatus). */
  draftAiFeedbackJson?: string | null
  errorClassificationEdits?: Record<string, {
    teacherAction: 'keep' | 'correct' | 'reject'
    errorCode: string
    category: string
    teacherNote: string
  }>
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
  finalScore?: number | null
  subtotal?: number | null
  mcqEarned?: number | null
  mcqMax?: number | null
  essayEarned?: number | null
  essayMax?: number | null
  pendingEssayCount?: number | null
  version?: string | null
  gradesPublishedAt?: string | null
  violationCount?: number
}

export interface AssignmentGradingMockData {
  assignmentId: string
  title: string
  className: string
  deadline: string
  totalScore: number
  importJobId?: string | null
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  questions: AssignmentGradingQuestion[]
  students: AssignmentGradingStudent[]
}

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
  aiSuggestedScore?: number | null
  gradingStatus?: string | null
  gradedBy?: string | null
  aiFeedbackJson?: string | null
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
  hasRubric?: boolean
  visual?: PublishedStemVisual | null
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
  questionGrades: Array<{
    questionId: string
    score: number | null
    comment?: string | null
    aiSuggestedScore?: number | null
    gradingStatus?: string | null
    aiFeedbackJson?: string | null
  }>
}

export interface TeacherAttemptGradeResultResponse {
  attemptId: string
  status: string
  score: number | null
  totalScore: number
}

export interface UnpublishExamResultResponse {
  assignmentId: string
  jobId: string
  classId: string
  assignmentStatus: string
  jobStatus: string
}
