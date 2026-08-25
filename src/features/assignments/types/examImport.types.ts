export type ExamImportStatus =
  | 'QUEUED'
  | 'PROCESSING'
  | 'REVIEW_REQUIRED'
  | 'VERIFIED'
  | 'PUBLISHED'
  | 'FAILED'

export type ExamImportStage =
  | 'UPLOAD'
  | 'QUEUED'
  | 'PREVIEW'
  | 'EXTRACTION'
  | 'AI_PROCESSING'
  | 'VALIDATION'
  | 'COMPLETED'

export type ExamQuestionType = 'MULTIPLE_CHOICE' | 'ESSAY'

export interface NormalizedBbox {
  x: number
  y: number
  width: number
  height: number
}

export interface ExamQuestionOption {
  optionId: string
  content: string
  isCorrect: boolean
}

export interface ReviewQuestion {
  questionId: string
  type: ExamQuestionType
  content: string
  score: number
  orderIndex: number
  options: ExamQuestionOption[]
  answerGuide?: string | null
  confidence?: number | null
  source: {
    pageNumber: number
    bbox: NormalizedBbox
  }
}

export interface ExamPreviewPage {
  pageNumber: number
  imageUrl: string
  width: number
  height: number
}

export interface ExamReviewIssue {
  issueId: string
  questionId: string | null
  severity: 'INFO' | 'WARNING' | 'ERROR'
  message: string
}

export interface ExamImportJob {
  jobId: string
  status: ExamImportStatus
  progress: number
  currentStage: ExamImportStage
  examName: string
  classId: string
  errorCode?: string | null
  errorMessage?: string | null
}

export interface ExamImportReview {
  job: ExamImportJob
  className: string
  subjectName: string
  gradeLevel: string
  originalFileName: string
  previewPdfUrl: string | null
  previewPages: ExamPreviewPage[]
  questions: ReviewQuestion[]
  reviewIssues: ExamReviewIssue[]
}

export interface CreateExamImportInput {
  file: File
  examName: string
  classId: string
  subjectId: string
  gradeLevel: string
}

export interface CreateExamImportResponse {
  jobId: string
  status: 'QUEUED'
}

export interface UpdateExamQuestionInput {
  type: ExamQuestionType
  content: string
  score: number
  options: ExamQuestionOption[]
  answerGuide?: string | null
}

export interface PublishExamImportResponse {
  assignmentId: string
  status: 'PUBLISHED'
}

export interface TrackedExamImportJob {
  jobId: string
  examName: string
  classId: string
  createdAt: string
  lastNotifiedStatus?: ExamImportStatus
}
