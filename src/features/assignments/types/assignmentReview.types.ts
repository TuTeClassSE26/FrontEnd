import type { AssignmentImportJob, AssignmentImportStatus } from './assignmentImport.types'
import type { AssignmentQuestion } from './assignmentQuestion.types'

export interface AssignmentReviewIssue {
  issueId: string
  questionId: string | null
  severity: 'INFO' | 'WARNING' | 'ERROR'
  message: string
}

export interface AssignmentReview {
  job: AssignmentImportJob
  className: string
  subjectName: string
  subjectId: string
  gradeLevel: string
  sessionId: string
  originalFileName: string
  previewPdfUrl: string | null
  questions: AssignmentQuestion[]
  reviewIssues: AssignmentReviewIssue[]
}

export interface ExamImportReviewResponseDto {
  jobId: string
  status: AssignmentImportStatus
  examName: string
  subjectId: string
  gradeId: string
  sessionId: string
  previewUrl: string | null
  previewReference: string | null
  questions: ExamImportReviewQuestionResponseDto[]
  reviewIssues: ExamImportReviewIssueResponseDto[]
}

export interface ExamImportReviewIssueResponseDto {
  code: string
  message: string
  severity: string
  field: string | null
}

export interface ExamImportReviewQuestionResponseDto {
  questionId: string
  orderIndex: number
  questionType: string
  content: string
  score: number
  explanation: string | null
  choices: Array<{ optionId: string; content: string; isCorrect: boolean; orderIndex: number }>
  reviewIssues: ExamImportReviewIssueResponseDto[]
}
