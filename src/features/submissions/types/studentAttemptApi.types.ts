import type { PublishedStemVisual } from '@/shared/types/publishedStemVisual.types'
type StudentExamAttemptStatus = 'InProgress' | 'Submitted' | 'Graded' | 'Expired'
import type { SessionStatus,SubmitReason } from './antiCheat.types'

export interface StudentAttemptStartResponse {
  attemptId: string
  examId: string
  examName: string
  startedAt: string
  expiresAt: string
  durationMinutes: number | null
  status: StudentExamAttemptStatus
  violationCount?: number
  sessionStatus?: SessionStatus
  submitReason?: SubmitReason | null
}

export interface StudentChoiceResponse {
  optionId: string
  content: string
  orderIndex: number | null
}

export interface StudentQuestionResponse {
  visual?: PublishedStemVisual | null
  questionId: string
  orderIndex: number
  questionType: string
  content: string
  score: number
  choices: StudentChoiceResponse[]
}

export interface StudentAnswerAttachmentResponse {
  attachmentId: string
  fileName: string
  originalName: string
  contentType: string
  sizeBytes: number
  url: string
  previewUrl?: string | null
}

export interface StudentSavedAnswerResponse {
  questionId: string
  selectedOptionId: string | null
  answerText: string | null
  attachments?: StudentAnswerAttachmentResponse[] | null
}

export interface StudentAttemptResponse {
  attemptId: string
  examId: string
  examTitle: string
  startedAt: string
  expiresAt: string
  durationMinutes: number | null
  status: StudentExamAttemptStatus
  questions: StudentQuestionResponse[]
  savedAnswers: StudentSavedAnswerResponse[]
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  violationCount?: number
  sessionStatus?: SessionStatus
  submitReason?: SubmitReason | null
}

export interface SaveStudentAnswerRequest {
  selectedOptionId: string | null
  answerText?: string | null
}

export interface StudentEssayStepResult {
  stepNumber: number
  stepName?: string | null
  description: string
  status: string
  awardedScore?: number | null
  maxScore?: number | null
  feedback?: string | null
  evidence?: string | null
  consequentialError?: boolean
}

export interface StudentReviewMarkLayer {
  layerKey: string
  pageIndex: number
  annotations: unknown
}

export interface StudentReviewFile {
  attachmentId: string
  originalName: string
  contentType: string
  kind: string
  url: string
  previewUrl?: string | null
  layers?: StudentReviewMarkLayer[] | null
}

export interface StudentQuestionResultItem {
  questionId: string
  orderIndex: number
  questionType: string
  content: string
  score: number
  earnedScore?: number | null
  choices: StudentChoiceResponse[]
  selectedOptionIds?: string[]
  selectedOptionId?: string | null
  answerText?: string | null
  answerImageUrl?: string | null
  correctOptionIds?: string[] | null
  isCorrect?: boolean | null
  feedback?: string | null
  steps?: StudentEssayStepResult[] | null
  files?: StudentReviewFile[] | null
  visual?: PublishedStemVisual | null
}

export interface StudentAttemptResultResponse {
  attemptId: string
  examId: string
  examTitle: string
  subjectName?: string
  categoryName?: string
  status: string
  score: number | null
  totalScore: number | null
  correctCount: number | null
  wrongCount: number | null
  unansweredCount: number | null
  totalQuestions: number
  startedAt: string
  submittedAt: string | null
  durationSeconds: number | null
  allStudentsCompleted?: boolean
  canViewScore?: boolean
  violationCount?: number
  sessionStatus?: SessionStatus
  submitReason?: SubmitReason | null
  questions?: StudentQuestionResultItem[]
  savedAnswers?: StudentSavedAnswerResponse[]
  teacherFeedback?: string | null
}



export interface StudentAttachmentOcrResult {
  extractedText: string
  studentSteps?: Array<{ stepNumber: number; text: string; formulaLatex?: string | null }>
  confidence?: number | null
}

