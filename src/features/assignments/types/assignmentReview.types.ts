import type { AssignmentImportJob, AssignmentPreviewPage } from './assignmentImport.types'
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
  gradeLevel: string
  originalFileName: string
  previewPdfUrl: string | null
  previewPages: AssignmentPreviewPage[]
  questions: AssignmentQuestion[]
  reviewIssues: AssignmentReviewIssue[]
}
