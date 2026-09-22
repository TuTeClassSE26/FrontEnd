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

function isEssayAssignmentQuestion(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  return ('type' in question && question.type === 'ESSAY')
    || ('questionType' in question && question.questionType === 'ESSAY')
}

export function getAssignmentQuestionIssues(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  const issues: string[] = []
  const score = question.score ?? 0
  if (!question.content.trim()) issues.push('Thiếu nội dung câu hỏi')
  if (!Number.isFinite(score) || score <= 0) issues.push('Điểm phải lớn hơn 0')

  if (isEssayAssignmentQuestion(question)) {
    if (question.options.length > 0) issues.push('Câu tự luận không được có phương án')
    return issues
  }

  if (question.options.length < 2) issues.push('Cần ít nhất hai phương án')
  if (question.options.some((option) => !option.content.trim())) issues.push('Thiếu nội dung phương án')

  const correctCount = question.options.filter((option) => option.isCorrect).length
  const selectionMode = question.selectionMode ?? (correctCount > 1 ? 'MULTIPLE' : 'SINGLE')
  if (selectionMode === 'MULTIPLE') {
    if (correctCount < 2) issues.push('Cần ít nhất hai đáp án đúng')
  } else if (correctCount === 0) {
    issues.push('Chưa chọn đáp án đúng')
  } else if (correctCount !== 1) {
    issues.push('Cần đúng một đáp án')
  }
  return issues
}

export function getAssignmentQuestionCompleteness(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  const issues = [...getAssignmentQuestionIssues(question)]
  if (isEssayAssignmentQuestion(question) && !question.explanation?.trim()) {
    issues.push('Chưa có đáp án / cách giải mẫu')
  }
  if (!issues.length) return { ready: true, label: 'Đã có đáp án', issues }
  const onlyMissingCorrect = issues.length === 1 && issues[0] === 'Chưa chọn đáp án đúng'
  const onlyMissingSample = issues.length === 1 && issues[0] === 'Chưa có đáp án / cách giải mẫu'
  return {
    ready: false,
    label: onlyMissingCorrect ? 'Chưa chọn đáp án' : onlyMissingSample ? 'Chưa có đáp án' : 'Chưa hoàn chỉnh',
    issues,
  }
}

export function isAssignmentQuestionValid(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  return getAssignmentQuestionIssues(question).length === 0
}
