import type { AssignmentImportJob, AssignmentImportStatus } from './assignmentImport.types'
import type { AssignmentQuestion } from './assignmentQuestion.types'

export interface AssignmentSourceBbox { x: number; y: number; width: number; height: number }

export interface AssignmentReviewBlock {
  blockId: string
  pageNumber: number
  blockType: 'text' | 'formula' | 'image' | 'table' | string
  bbox: AssignmentSourceBbox
  text: string | null
}

export interface AssignmentReviewIssue {
  issueId: string
  questionId: string | null
  severity: 'INFO' | 'WARNING' | 'ERROR'
  message: string
  pageNumber: number | null
  blockId: string | null
  bbox: AssignmentSourceBbox | null
  status: string | null
}

export interface AssignmentReview {
  job: AssignmentImportJob
  className: string
  subjectName: string
  subjectId: string
  gradeLevel: string
  sessionId: string
  durationMinutes: number | null
  originalFileName: string
  previewPdfUrl: string | null
  questions: AssignmentQuestion[]
  reviewIssues: AssignmentReviewIssue[]
  blocks: AssignmentReviewBlock[]
}

export interface ExamImportReviewResponseDto {
  jobId: string
  status: AssignmentImportStatus
  examName: string
  subjectId: string
  gradeId: string
  sessionId: string
  durationMinutes?: number | null
  previewUrl: string | null
  previewReference: string | null
  questions: ExamImportReviewQuestionResponseDto[]
  reviewIssues: ExamImportReviewIssueResponseDto[]
  blocks?: ExamImportReviewBlockResponseDto[]
}

export interface ExamImportReviewIssueResponseDto {
  code: string
  message: string
  severity: string
  field: string | null
  pageNumber?: number | null
  blockId?: string | null
  bbox?: AssignmentSourceBbox | null
  status?: string | null
  candidates?: unknown[]
}

export interface ExamImportReviewBlockResponseDto {
  blockId: string
  pageNumber: number
  blockType: string
  bbox: AssignmentSourceBbox
  text?: string | null
}

export interface ExamImportReviewQuestionResponseDto {
  questionId: string
  orderIndex: number
  label?: string | null
  sequence?: number | null
  questionType: string
  content: string
  contentFormat?: 'markdown' | 'plain'
  imageUrl?: string | null
  imageKey?: string | null
  answer?: string | null
  answers?: string[]
  sourceBlockIds?: string[]
  pageNumber?: number | null
  score: number
  explanation: string | null
  choices: Array<{ optionId: string; label?: string; content: string; isCorrect?: boolean; orderIndex: number }>
  reviewIssues: ExamImportReviewIssueResponseDto[]
}
