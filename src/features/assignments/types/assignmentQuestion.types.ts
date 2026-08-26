export type AssignmentQuestionType = 'MULTIPLE_CHOICE' | 'ESSAY'
export type AssignmentQuestionSelectionMode = 'SINGLE' | 'MULTIPLE'

export interface NormalizedBbox {
  x: number
  y: number
  width: number
  height: number
}

export interface AssignmentQuestionOption {
  optionId: string
  content: string
  isCorrect: boolean
}

export interface AssignmentQuestion {
  questionId: string
  type: AssignmentQuestionType
  selectionMode?: AssignmentQuestionSelectionMode
  content: string
  score: number
  orderIndex: number
  options: AssignmentQuestionOption[]
  answerGuide?: string | null
  confidence?: number | null
  source: {
    pageNumber: number
    bbox: NormalizedBbox
  }
}

export interface UpdateAssignmentQuestionInput {
  type: AssignmentQuestionType
  selectionMode: AssignmentQuestionSelectionMode | null
  content: string
  score: number
  options: AssignmentQuestionOption[]
  answerGuide?: string | null
}
