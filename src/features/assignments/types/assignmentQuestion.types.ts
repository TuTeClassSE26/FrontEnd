export type AssignmentQuestionType = 'MULTIPLE_CHOICE' | 'ESSAY'

export interface AssignmentQuestionOption {
  optionId: string
  content: string
  label?: string
  isCorrect?: boolean
  orderIndex?: number
}

export interface AssignmentQuestion {
  questionId: string
  assignmentId?: string
  type?: AssignmentQuestionType
  content: string
  score?: number
  orderIndex?: number
  order?: number
  options: AssignmentQuestionOption[]
  explanation?: string | null
  reviewIssues?: Array<{ code: string; message: string; severity: string; field: string | null }>
}

export interface UpdateAssignmentQuestionInput {
  orderIndex: number
  content: string
  score: number
  options: AssignmentQuestionOption[]
  explanation?: string | null
}
