import type { Rubric } from '@/features/grading'

export type AssignmentQuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY'

/** The barem written for an AI proposal of an essay, before the teacher applies the proposal. */
export interface ProposalRubricState {
  status: 'idle' | 'loading' | 'ready' | 'failed'
  rubric: Rubric | null
}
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
  /** Publish this figure-data question as text: the content now states the figure data itself. */
  dropFigure?: boolean
  /** Figure construction from an applied AI edit: the next figure is drawn from it. */
  figureSource?: string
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
  dropFigure?: boolean
  figureSource?: string
}

/** One question being edited: the draft, the last saved copy it is compared with, and its save state. */
export interface AssignmentQuestionDraftRecord {
  draft: AssignmentQuestionDraft
  /** Serialized update input of the last copy the server holds. */
  baseline: string
  dirty: boolean
  saving: boolean
  error: string | null
  /** The server holds a newer version of this question; autosave is paused until the teacher chooses. */
  conflict?: { contentRevision?: string } | null
}
