import type { AssignmentQuestion } from '../types/assignmentQuestion.types'

export function getAssignmentQuestionNumber(question: AssignmentQuestion) {
  return question.sequence ?? question.orderIndex ?? question.order ?? 1
}

export function getAssignmentQuestionLabel(question: AssignmentQuestion) {
  const label = question.label?.trim()
  if (!label) return `Câu ${getAssignmentQuestionNumber(question)}`
  return /^câu\b/i.test(label) ? label : `Câu ${label}`
}

export function hasRichAssignmentContent(content: string) {
  return /\${1,2}[\s\S]+?\${1,2}/.test(content)
    || /!\[[^\]]*]\([^)]+\)/.test(content)
    || /\[[^\]]+]\([^)]+\)/.test(content)
    || /(^|\n)\s*(?:#{1,6}\s|[-+*]\s|\d+\.\s)/.test(content)
    || /(?:\*\*|__|~~|`)[\s\S]+?(?:\*\*|__|~~|`)/.test(content)
}
