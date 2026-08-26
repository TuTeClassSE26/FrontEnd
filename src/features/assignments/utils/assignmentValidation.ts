import type { AssignmentPublicationFormValue } from '../types/assignmentPublication.types'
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
  if (!question.content.trim() || !Number.isFinite(question.score) || question.score <= 0) return false
  if (question.type === 'ESSAY') return true
  const correctCount = question.options.filter((option) => option.isCorrect).length
  const selectionMode = question.selectionMode ?? 'SINGLE'
  return question.options.length >= 2
    && question.options.every((option) => option.content.trim().length > 0)
    && (selectionMode === 'MULTIPLE' ? correctCount >= 2 : correctCount === 1)
}

export function validatePublication(value: AssignmentPublicationFormValue) {
  const errors: Partial<Record<keyof AssignmentPublicationFormValue, string>> = {}
  if (!value.title.trim()) errors.title = 'Tiêu đề bài tập là bắt buộc.'
  if (value.assignmentType === 'EXAM' && (!Number.isInteger(value.durationMinutes) || Number(value.durationMinutes) <= 0)) {
    errors.durationMinutes = 'Thời lượng phải là số nguyên dương.'
  }
  if (value.assignmentType === 'HOMEWORK' && !value.deadline) errors.deadline = 'Bài tập phải có hạn nộp.'
  if (value.deadline && new Date(value.deadline).getTime() <= Date.now()) errors.deadline = 'Hạn nộp phải ở tương lai.'
  return errors
}
