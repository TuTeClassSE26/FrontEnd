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

function isTrueFalseAssignmentQuestion(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  return ('type' in question && question.type === 'TRUE_FALSE')
    || ('questionType' in question && question.questionType === 'TRUE_FALSE')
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

  if (isTrueFalseAssignmentQuestion(question)) {
    if (question.options.length < 2) issues.push('Cần ít nhất hai mệnh đề')
    if (question.options.some((option) => !option.content.trim())) issues.push('Thiếu nội dung mệnh đề')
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
  if (isEssayAssignmentQuestion(question) && !question.explanation?.trim() && !question.rubric?.finalAnswer?.trim()) {
    issues.push('Chưa có đáp án')
  }
  if (!issues.length) return { ready: true, label: 'Đã có đáp án', issues }
  const onlyMissingCorrect = issues.length === 1 && issues[0] === 'Chưa chọn đáp án đúng'
  const onlyMissingSample = issues.length === 1 && issues[0] === 'Chưa có đáp án'
  return {
    ready: false,
    label: onlyMissingCorrect ? 'Chưa chọn đáp án' : onlyMissingSample ? 'Chưa có đáp án' : 'Chưa hoàn chỉnh',
    issues,
  }
}

export function isAssignmentQuestionValid(question: AssignmentQuestion | UpdateAssignmentQuestionInput) {
  return getAssignmentQuestionIssues(question).length === 0
}

const teacherReviewMessages: Record<string, string> = {
  invalidLatex: 'Công thức đang hiển thị sai. Hãy sửa nội dung câu hoặc phương án cho khớp đề gốc.',
  missingChoice: 'Thiếu phương án so với đề gốc.',
  missingFigure: 'Thiếu hình minh họa. Hãy kiểm tra ảnh của câu này.',
  lowConfidence: 'Một phần chữ đọc chưa chắc. Hãy đối chiếu với đề gốc.',
  formulaConflict: 'Công thức có hai cách đọc. Hãy chọn nội dung đúng.',
  identityConflict: 'Nội dung có hai cách đọc. Hãy chọn bản đúng.',
  structureAnomaly: 'Cấu trúc câu chưa rõ. Hãy kiểm tra lại nội dung.',
  questionSequenceWarning: 'Thứ tự câu chưa khớp đề gốc.',
  pageBreakAnomaly: 'Câu có thể bị cắt giữa hai trang. Hãy kiểm tra nội dung.',
  llmVerifierUnsure: 'LLM verifier không chắc — cần giáo viên xem lại.',
  noCompatibleChecker: 'Chưa có checker tự động phù hợp cho dạng câu này.',
  modelAnswerDisagrees: 'Đáp án model không khớp khóa đã kiểm tra.',
  equivalentChoices: 'Các phương án tương đương nhau — cần chỉnh lại.',
  nearCopySample: 'Đề quá giống mẫu trong kho kiến thức.',
  duplicateWithinAssignment: 'Câu trùng ý với câu khác trong cùng đề.',
  stemHasNoTask: 'Stem chưa nêu rõ yêu cầu cho học sinh.',
  optionsInvalid: 'Phương án thiếu hoặc bị trùng.',
  aiVerificationNeedsReview: 'AI đánh dấu câu này cần giáo viên kiểm tra lại.',
}

export function teacherReviewIssueMessage(issue: { code?: string | null; message?: string | null }) {
  const code = issue.code?.trim() || inferReviewIssueCode(issue.message)
  if (code && teacherReviewMessages[code]) return teacherReviewMessages[code]
  const message = issue.message?.trim()
  if (message) return message
  return 'Nội dung câu cần kiểm tra lại trước khi xuất bản.'
}

function inferReviewIssueCode(message?: string | null) {
  const text = message?.toLowerCase() ?? ''
  if (text.includes('latex') || text.includes('unbalanced braces')) return 'invalidLatex'
  if (text.includes('missing choice')) return 'missingChoice'
  if (text.includes('missing figure') || text.includes('figure')) return 'missingFigure'
  if (text.includes('confidence')) return 'lowConfidence'
  if (text.includes('formula') && text.includes('conflict')) return 'formulaConflict'
  return ''
}

/** AI already keeps the independent verifier's key when it disagrees with the generator; nothing for the teacher to do. */
function isVerifierConflict(issue: { code?: string | null; message?: string | null }) {
  return issue.code === 'llmVerifierConflict' || /xung đột với LLM verifier/i.test(issue.message ?? '')
}

function isDoThiHamSoFalseAlarm(issue: { code?: string | null; message?: string | null }) {
  const message = issue.message ?? ''
  const isFigureWarning = issue.code === 'missingFigure' || message.includes('visual asset')
  return isFigureWarning && /đồ\s*thị\s*hàm\s*số/i.test(message)
}

export function isBalancedMathText(text: string) {
  let braces = 0
  let dollars = 0
  let escaped = false
  for (const char of text) {
    if (escaped) {
      escaped = false
      continue
    }
    if (char === '\\') {
      escaped = true
      continue
    }
    if (char === '$') {
      dollars += 1
      continue
    }
    if (char === '{') braces += 1
    else if (char === '}') {
      braces -= 1
      if (braces < 0) return false
    }
  }
  return braces === 0 && dollars % 2 === 0
}

function isStaleLatexWarning(
  issue: { code?: string | null; message?: string | null; questionId: string | null },
  questions: Array<{ questionId: string; content: string; options: Array<{ label?: string; content: string }> }> | undefined,
) {
  const code = issue.code?.trim() || inferReviewIssueCode(issue.message)
  if (code !== 'invalidLatex' || !issue.questionId || !questions) return false
  const question = questions.find((item) => item.questionId === issue.questionId)
  if (!question) return false
  const choiceLabel = issue.message?.match(/choice\s+([A-Z])/i)?.[1]?.toUpperCase()
  const targets = choiceLabel
    ? question.options.filter((option) => (option.label ?? '').toUpperCase() === choiceLabel).map((option) => option.content)
    : /stem/i.test(issue.message ?? '')
      ? [question.content]
      : [question.content, ...question.options.map((option) => option.content)]
  return targets.length > 0 && targets.every((text) => isBalancedMathText(text))
}

export function listTeacherReviewIssues<T extends { issueId: string; questionId: string | null; code?: string | null; message?: string | null }>(
  issues: T[],
  questions?: Array<{ questionId: string; content: string; options: Array<{ label?: string; content: string }> }>,
) {
  const seen = new Set<string>()
  const listed: Array<{ issue: T; message: string }> = []
  for (const issue of issues) {
    if (!issue.questionId || isVerifierConflict(issue) || isDoThiHamSoFalseAlarm(issue) || isStaleLatexWarning(issue, questions)) continue
    const message = teacherReviewIssueMessage(issue)
    const key = `${issue.questionId}:${message}`
    if (seen.has(key)) continue
    seen.add(key)
    listed.push({ issue, message })
  }
  return listed
}
