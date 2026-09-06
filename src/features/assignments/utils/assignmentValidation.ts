import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../types/assignmentQuestion.types'

export interface AssignmentFileError {
  code: 'EMPTY' | 'TYPE' | 'SIZE'
  message: string
}

const acceptedExtensions = ['.pdf', '.docx']
const acceptedMimeTypes = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

export function validateAssignmentFile(file: File, maxSizeMb: number): AssignmentFileError | null {
  if (file.size === 0) return { code: 'EMPTY', message: 'Tệp được chọn đang rỗng.' }
  const extensionValid = acceptedExtensions.some((extension) => file.name.toLowerCase().endsWith(extension))
  const mimeValid = !file.type || acceptedMimeTypes.includes(file.type)
  if (!extensionValid || !mimeValid) return { code: 'TYPE', message: 'Chỉ hỗ trợ tệp PDF hoặc DOCX.' }
  if (file.size > maxSizeMb * 1024 * 1024) return { code: 'SIZE', message: `Dung lượng tối đa là ${maxSizeMb} MB.` }
  return null
}

export function isAssignmentQuestionValid(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  const score = question.score ?? 0
  if (!question.content.trim() || !Number.isFinite(score) || score <= 0) return false
  const isEssay = ('type' in question && question.type === 'ESSAY')
    || ('questionType' in question && question.questionType === 'ESSAY')
  if (isEssay) return question.options.length === 0
  const correctCount = question.options.filter((option) => option.isCorrect).length
  const selectionMode = question.selectionMode ?? (correctCount > 1 ? 'MULTIPLE' : 'SINGLE')
  return question.options.length >= 2
    && question.options.every((option) => option.content.trim().length > 0)
    && (selectionMode === 'MULTIPLE' ? correctCount >= 2 : correctCount === 1)
}
