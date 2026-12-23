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
  code: string | null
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
  figureUrls?: Record<string, string>
  textbookSeriesId?: string | null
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
  figureUrls?: Record<string, string> | null
  textbookSeriesId?: string | null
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
  rubric?: string | object | null
  choices: Array<{ optionId: string; label?: string; content: string; isCorrect?: boolean; orderIndex: number }>
  reviewIssues: ExamImportReviewIssueResponseDto[]
  curriculumNodeId?: string | null
  chapterNodeId?: string | null
  chapterName?: string | null
  lessonNodeId?: string | null
  lessonName?: string | null
  knowledgeName?: string | null
  cognitiveLevel?: 'Recognize' | 'Understand' | 'Apply' | 'ApplyHigh' | null
  tagSource?: 'Matrix' | 'AiSuggested' | 'Teacher' | null
  tagConfidence?: number | null
  tagConfirmed?: boolean
  contentRevision?: string | null
}

export type QuestionAiEditStatus = 'queued' | 'processing' | 'completed' | 'failed'

export interface RequestQuestionAiEditInput {
  prompt: string
  content: string
  questionType: 'MCQ' | 'TRUE_FALSE' | 'ESSAY'
  explanation: string | null
  choices: Array<{
    optionId: string | null
    content: string
    isCorrect: boolean
    orderIndex: number
    label?: string
  }>
  /** Set when prompting again on an unapplied proposal: the figure that proposal would draw. */
  figure?: { figureSource: string | null; hasFigure: boolean }
  /** Curriculum tags: a harder figure only uses this chapter and the chapters before it. */
  chapterName?: string | null
  lessonName?: string | null
  /** The learning requirement ("Yêu cầu cần đạt"): the edit keeps testing it. */
  knowledgeName?: string | null
  cognitiveLevel?: string | null
}

export interface QuestionAiEditAccepted {
  editId: string
  status: QuestionAiEditStatus
}

export interface QuestionAiEdit {
  editId: string
  jobId: string
  questionId: string
  status: QuestionAiEditStatus
  warning: string | null
  errorMessage: string | null
  proposedQuestion: ExamImportReviewQuestionResponseDto | null
  /** The teacher asked for a figure, or the edited question relies on one. */
  needsVisual?: boolean
  /** Construction of the figure matching the edited question; saved with the applied proposal. */
  figureSource?: string | null
  /**
   * What applying the proposal does to the figure: redraw it from the edited question, keep the current one
   * (wording edit), remove it (the stem now states its data), or nothing (no figure involved).
   */
  figureAction?: QuestionAiEditFigureAction
  /** Short-lived URL of the figure drawn for the proposal (redraw only). */
  figurePreviewUrl?: string | null
}

export type QuestionAiEditFigureAction = 'none' | 'keep' | 'redraw' | 'remove'
