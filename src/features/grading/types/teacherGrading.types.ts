import type { PublishedStemVisual } from '@/shared/types/publishedStemVisual.types'
import type { SingleQuestionEvaluationResult } from './essayGrading.types'
import type { SubmissionAttachment } from './submissionAnnotation.types'

export type TeacherGradingStudentStatus = 'needs_grading' | 'late' | 'graded'

export interface TeacherGradingQuestion {
  questionId: string
  type: 'multiple_choice' | 'true_false' | 'essay'
  content: string
  score: number
  options?: Array<{ optionId?: string; label: string; content: string; isCorrect?: boolean }>
  correctOptionLabel?: string
  hasRubric?: boolean
  visual?: PublishedStemVisual | null
}

export interface TeacherGradingAnswer {
  questionId: string
  selectedOptionLabel?: string
  text?: string
  imageUrls?: string[]
  attachments?: SubmissionAttachment[]
  score: number | null
  comment: string
  aiSuggestedScore?: number | null
  aiFeedbackJson?: string | null
  gradingStatus?: string | null
  gradedBy?: string | null
  aiResult?: SingleQuestionAiEvaluationResult | SingleQuestionEvaluationResult | null
  /** Opt-in: confirm stamps AI_DETECTED taxonomy errors as TEACHER_VERIFIED. */
  confirmErrorClassifications?: boolean
  draftAiFeedbackJson?: string | null
  errorClassificationEdits?: Record<string, {
    teacherAction: 'keep' | 'correct' | 'reject'
    errorCode: string
    category: string
    teacherNote: string
  }>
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
  gradesPublishedAt?: string | null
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
  feedback?: string | null
  aiSuggestedScore?: number | null
  aiFeedbackJson?: string | null
  gradingStatus?: string | null
  gradedBy?: string | null
  attachments: TeacherGradingAttachmentResponse[]
}

export interface TeacherGradingStudentResponse {
  violationCount?: number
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
  gradesPublishedAt?: string | null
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
  questionGrades: Array<{ questionId: string; score: number | null; comment?: string | null; gradingStatus?: string | null; gradedBy?: string | null; aiSuggestedScore?: number | null; aiFeedbackJson?: string | null }>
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

export interface StepEvaluationDto {
  stepIndex: number
  stepName?: string | null
  matchedKeyStepId: string | null
  matchedMethodId?: string | null
  maxScore?: number | null
  awardedScore?: number | null
  status: string
  isFirstMeaningfulError: boolean
  consequentialError: boolean
  deduction: number
  feedback: string | null
  verifierType: string | null
  evidence: string | null
  confidence: number | null
}

export interface SingleQuestionAiEvaluationResult {
  overallFeedback?: string | null
  detectedAlternativeMethod?: boolean
  isAutoGeneratedRubric?: boolean
  warningMessage?: string | null
  referenceId?: string | null
  referenceVersion?: number | null
  detectedMethodId?: string | null
  methodMatchConfidence?: number | null
  attemptId: string
  questionId: string
  suggestedScore: number
  maxPossibleScore: number
  reviewStatus: string
  detectedMethodName: string | null
  stepEvaluations: StepEvaluationDto[]
  teacherReviewReasons: string[] | null
}

export interface SubmissionAiEvaluationResult {
  attemptId: string
  totalQuestions: number
  questionResults: SingleQuestionAiEvaluationResult[]
}

export interface BatchClassAiGradingResult {
  assignmentId: string
  totalSubmissionsQueued: number
  totalEssayQuestionsQueued: number
  skippedQuestionCount?: number
  /** Empty or OCR-unreadable answers left out of the batch; they need manual grading. */
  skippedUnreadableAnswers?: { attemptId: string; questionId: string }[]
  warningMessage?: string | null
}

export interface ConfirmGradeAnswerInput {
  finalScore: number
  feedbackComment?: string | null
  gradedBy?: string | null
  confirmErrorClassifications?: boolean
  aiFeedbackJson?: string | null
}

export interface StudentSavedAnswerResponse {
  questionId: string
  selectedOptionId: string | null
  answerText: string | null
  score: number | null
  feedback: string | null
  aiSuggestedScore: number | null
  aiFeedbackJson: string | null
  gradingStatus: string | null
  gradedBy: string | null
  attachments: TeacherGradingAttachmentResponse[] | null
}
