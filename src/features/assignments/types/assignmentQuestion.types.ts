import type { Rubric } from '@/features/grading'

export type AssignmentQuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY'
export type AssignmentQuestionSelectionMode = 'SINGLE' | 'MULTIPLE'

export interface AssignmentQuestionOption {
  optionId: string
  content: string
  label?: string
  isCorrect?: boolean
  orderIndex?: number
}

export interface AssignmentQuestionDraftOption extends AssignmentQuestionOption {
  clientKey: string
}

export interface AssignmentQuestionDraft extends Omit<AssignmentQuestion, 'type' | 'selectionMode' | 'score' | 'orderIndex' | 'options' | 'explanation'> {
  type: AssignmentQuestionType
  selectionMode: AssignmentQuestionSelectionMode
  score: number
  orderIndex: number
  options: AssignmentQuestionDraftOption[]
  explanation: string
  rubric?: Rubric | null
  preservedMcqOptions: AssignmentQuestionDraftOption[]
  preservedMcqExplanation: string
  preservedEssayExplanation: string
}

export interface AssignmentQuestion {
  questionId: string
  questionVersion?: number
  snapshotHash?: string
  assignmentId?: string
  type?: AssignmentQuestionType
  selectionMode?: AssignmentQuestionSelectionMode
  label?: string | null
  sequence?: number | null
  content: string
  contentFormat?: 'markdown' | 'plain'
  imageUrl?: string | null
  imageKey?: string | null
  sourceBlockIds?: string[]
  pageNumber?: number | null
  score?: number
  orderIndex?: number
  order?: number
  options: AssignmentQuestionOption[]
  explanation?: string | null
  rubric?: Rubric | null
  reviewIssues?: Array<{ code: string; message: string; severity: string; field: string | null }>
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
  /** Server hash of the editable content; sent back on save so a stale copy cannot overwrite a newer one. */
  contentRevision?: string
}

export interface UpdateAssignmentQuestionInput {
  expectedQuestionVersion?: number
  expectedSnapshotHash?: string
  expectedContentRevision?: string
  questionType: 'MCQ' | 'TRUE_FALSE' | 'ESSAY'
  selectionMode?: AssignmentQuestionSelectionMode
  orderIndex: number
  content: string
  score: number
  options: Array<Omit<AssignmentQuestionOption, 'optionId'> & { optionId: string | null }>
  explanation?: string | null
  rubric?: Rubric | null
  updateTags?: boolean
  curriculumNodeId?: string | null
  cognitiveLevel?: 'Recognize' | 'Understand' | 'Apply' | 'ApplyHigh' | null
  tagConfirmed?: boolean
}
