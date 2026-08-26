export interface AssignmentQuestionOption {
  optionId: string
  label: string
  content: string
}

export interface AssignmentQuestion {
  questionId: string
  assignmentId: string
  order: number
  content: string
  options: AssignmentQuestionOption[]
}
