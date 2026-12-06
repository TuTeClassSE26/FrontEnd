import type {
  AssignmentImportJob,
  AssignmentImportJobStatusResponseDto,
  AssignmentImportStage,
  TrackedAssignmentImportJob,
} from '../types/assignmentImport.types'
import type { AssignmentQuestion } from '../types/assignmentQuestion.types'
import type {
  AssignmentReview,
  AssignmentReviewIssue,
  ExamImportReviewIssueResponseDto,
  ExamImportReviewQuestionResponseDto,
  ExamImportReviewResponseDto,
} from '../types/assignmentReview.types'
import { isNormalizedBbox } from '../utils/bbox.utils'

function requireObject(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new Error(message)
  return value as Record<string, unknown>
}

function requireString(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Phản hồi Backend thiếu ${field}.`)
  return value
}

function mapStage(stage: string | null, status: AssignmentImportJobStatusResponseDto['status'], progress: number): AssignmentImportStage {
  if (status === 'UPLOADING') return 'UPLOAD'
  if (status === 'QUEUED') return 'QUEUED'
  if (['REVIEW_REQUIRED', 'VERIFIED', 'PUBLISHED'].includes(status)) return 'COMPLETED'
  const normalized = stage?.trim().toLowerCase() ?? ''
  if (normalized.includes('upload') || normalized.includes('storage')) return 'UPLOAD'
  if (normalized.includes('queue')) return 'QUEUED'
  if (normalized.includes('preview') || normalized.includes('download')) return 'PREVIEW'
  if (normalized.includes('extract') || normalized.includes('ocr')) return 'EXTRACTION'
  if (
    normalized.includes('formula')
    || normalized.includes('normaliz')
    || normalized.includes('risk')
    || normalized.includes('structure')
    || normalized.includes('ai')
    || normalized.includes('generat')
    || normalized.includes('planning')
  ) return 'AI_PROCESSING'
  if (normalized.includes('validat') || normalized.includes('artifact')) return 'VALIDATION'
  if (progress >= 85) return 'VALIDATION'
  if (progress >= 55) return 'AI_PROCESSING'
  if (progress >= 25) return 'EXTRACTION'
  return 'PREVIEW'
}

export function mapAssignmentImportJobResponse(value: unknown, metadata?: Partial<TrackedAssignmentImportJob>): AssignmentImportJob {
  const raw = requireObject(value, 'Phản hồi trạng thái xử lý đề không hợp lệ.') as unknown as AssignmentImportJobStatusResponseDto
  const status = requireString(raw.status, 'status') as AssignmentImportJobStatusResponseDto['status']
  const progress = Number(raw.progress)
  if (!Number.isFinite(progress)) throw new Error('Phản hồi Backend có progress không hợp lệ.')
  return {
    jobId: requireString(raw.jobId, 'jobId'), status, progress,
    currentStage: mapStage(raw.currentStage, status, progress),
    examName: metadata?.examName?.trim() || 'Đề đang xử lý', classId: (typeof raw.classId === 'string' ? raw.classId.trim() : '') || metadata?.classId?.trim() || '',
    errorCode: raw.error?.code ?? null, errorMessage: raw.error?.message ?? null,
  }
}

function mapIssue(issue: ExamImportReviewIssueResponseDto, index: number, questionId: string | null): AssignmentReviewIssue {
  const normalized = issue.severity.trim().toLowerCase()
  return {
    issueId: `${questionId ?? 'global'}:${issue.code}:${issue.field ?? ''}:${index}`, questionId,
    code: issue.code?.trim() || null,
    severity: ['critical', 'high', 'error'].includes(normalized)
      ? 'ERROR'
      : ['low', 'info'].includes(normalized) ? 'INFO' : 'WARNING',
    message: issue.message,
    pageNumber: Number.isInteger(issue.pageNumber) && Number(issue.pageNumber) > 0 ? Number(issue.pageNumber) : null,
    blockId: typeof issue.blockId === 'string' && issue.blockId.trim() ? issue.blockId : null,
    bbox: isNormalizedBbox(issue.bbox) ? issue.bbox : null,
    status: typeof issue.status === 'string' ? issue.status : null,
  }
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeChoiceLabel(value: unknown, orderIndex: number) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : String.fromCharCode(64 + Math.max(1, orderIndex))
}

function stripRepeatedChoiceLabel(content: unknown, label: string) {
  if (typeof content !== 'string') throw new Error('Phản hồi Backend có content của lựa chọn không hợp lệ.')
  return content.trim().replace(new RegExp(`^${escapeRegExp(label)}\\s*[.)]\\s*`, 'i'), '')
}

export function mapAssignmentQuestionResponse(value: unknown): AssignmentQuestion {
  const raw = requireObject(value, 'Phản hồi câu hỏi không hợp lệ.') as unknown as ExamImportReviewQuestionResponseDto
  if (!Array.isArray(raw.choices) || !Array.isArray(raw.reviewIssues)) throw new Error('Phản hồi câu hỏi thiếu choices hoặc reviewIssues.')
  const answerLabels = Array.isArray(raw.answers)
    ? raw.answers.filter((answer): answer is string => typeof answer === 'string').map((answer) => answer.trim().toUpperCase())
    : typeof raw.answer === 'string' ? raw.answer.split(',').map((answer) => answer.trim().toUpperCase()) : []
  const isTrueFalse = raw.questionType === 'TRUE_FALSE'
  const options = raw.choices.map((choice, index) => {
    const orderIndex = Number(choice.orderIndex) || index + 1
    const label = isTrueFalse
      ? (typeof choice.label === 'string' && /^[a-h]$/i.test(choice.label.trim())
        ? choice.label.trim().toLowerCase()
        : String.fromCharCode(97 + index))
      : normalizeChoiceLabel(choice.label, orderIndex)
    return {
      optionId: requireString(choice.optionId, `choices[${index}].optionId`),
      label,
      content: stripRepeatedChoiceLabel(choice.content, label),
      isCorrect: typeof choice.isCorrect === 'boolean' ? choice.isCorrect : answerLabels.includes(label.toUpperCase()),
      orderIndex,
    }
  })
  const correctCount = options.filter((option) => option.isCorrect).length
  return {
    questionId: requireString(raw.questionId, 'questionId'),
    type: raw.questionType === 'ESSAY' ? 'ESSAY' : isTrueFalse ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE',
    selectionMode: raw.questionType === 'MCQ' && correctCount > 1 ? 'MULTIPLE' : 'SINGLE',
    label: typeof raw.label === 'string' ? raw.label.trim() || null : null,
    sequence: Number.isInteger(raw.sequence) ? raw.sequence : null,
    content: requireString(raw.content, 'content'),
    contentFormat: raw.contentFormat === 'plain' ? 'plain' : 'markdown',
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : null,
    imageKey: typeof raw.imageKey === 'string' ? raw.imageKey : null,
    sourceBlockIds: Array.isArray(raw.sourceBlockIds) ? raw.sourceBlockIds.filter((id): id is string => typeof id === 'string') : [],
    pageNumber: Number.isInteger(raw.pageNumber) && Number(raw.pageNumber) > 0 ? Number(raw.pageNumber) : null,
    score: Number(raw.score), orderIndex: Number(raw.orderIndex),
    options,
    explanation: raw.explanation ?? null,
    rubric: typeof raw.rubric === 'string' && raw.rubric.trim()
      ? (() => { try { return JSON.parse(raw.rubric) } catch { return null } })()
      : (typeof raw.rubric === 'object' && raw.rubric !== null ? raw.rubric as any : null),
    reviewIssues: raw.reviewIssues,
    curriculumNodeId: typeof raw.curriculumNodeId === 'string' ? raw.curriculumNodeId : null,
    chapterNodeId: typeof raw.chapterNodeId === 'string' ? raw.chapterNodeId : null,
    chapterName: typeof raw.chapterName === 'string' ? raw.chapterName : null,
    lessonNodeId: typeof raw.lessonNodeId === 'string' ? raw.lessonNodeId : null,
    lessonName: typeof raw.lessonName === 'string' ? raw.lessonName : null,
    knowledgeName: typeof raw.knowledgeName === 'string' ? raw.knowledgeName : null,
    cognitiveLevel: raw.cognitiveLevel === 'Recognize' || raw.cognitiveLevel === 'Understand' || raw.cognitiveLevel === 'Apply'
      || raw.cognitiveLevel === 'ApplyHigh'
      ? raw.cognitiveLevel
      : null,
    tagSource: raw.tagSource === 'Matrix' || raw.tagSource === 'AiSuggested' || raw.tagSource === 'Teacher'
      ? raw.tagSource
      : null,
    tagConfidence: typeof raw.tagConfidence === 'number' ? raw.tagConfidence : null,
    tagConfirmed: raw.tagConfirmed === true,
    contentRevision: typeof raw.contentRevision === 'string' && raw.contentRevision ? raw.contentRevision : undefined,
  }
}

export function mapAssignmentReviewResponse(value: unknown, metadata?: Partial<TrackedAssignmentImportJob>): AssignmentReview {
  const raw = requireObject(value, 'Phản hồi review bài tập không hợp lệ.') as unknown as ExamImportReviewResponseDto
  if (!Array.isArray(raw.questions) || !Array.isArray(raw.reviewIssues)) throw new Error('Phản hồi review bài tập thiếu questions hoặc reviewIssues.')
  const job = mapAssignmentImportJobResponse({
    jobId: raw.jobId, status: raw.status, progress: 100,
    currentStage: raw.status === 'REVIEW_REQUIRED' ? 'reviewRequired' : raw.status.toLowerCase(),
    previewAvailable: Boolean(raw.previewUrl), completedAt: null, error: null,
  }, { ...metadata, examName: raw.examName })
  return {
    job, className: '', subjectName: '', subjectId: raw.subjectId, gradeLevel: raw.gradeId, sessionId: raw.sessionId,
    durationMinutes: Number.isInteger(raw.durationMinutes) && Number(raw.durationMinutes) > 0 ? Number(raw.durationMinutes) : null,
    originalFileName: metadata?.originalFileName ?? '', previewPdfUrl: raw.previewUrl,
    questions: raw.questions.map(mapAssignmentQuestionResponse),
    reviewIssues: [
      ...raw.reviewIssues.map((issue, index) => mapIssue(issue, index, null)),
      ...raw.questions.flatMap((question) => question.reviewIssues.map((issue, index) => mapIssue(issue, index, question.questionId))),
    ],
    blocks: Array.isArray(raw.blocks) ? raw.blocks.flatMap((block) => {
      if (typeof block.blockId !== 'string' || !block.blockId.trim()
        || !Number.isInteger(block.pageNumber) || block.pageNumber <= 0
        || !isNormalizedBbox(block.bbox)) return []
      return [{
        blockId: block.blockId,
        pageNumber: block.pageNumber,
        blockType: typeof block.blockType === 'string' ? block.blockType : 'text',
        bbox: block.bbox,
        text: typeof block.text === 'string' ? block.text : null,
      }]
    }) : [],
    figureUrls: raw.figureUrls && typeof raw.figureUrls === 'object'
      ? Object.fromEntries(Object.entries(raw.figureUrls).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
      : {},
    textbookSeriesId: typeof raw.textbookSeriesId === 'string' ? raw.textbookSeriesId : null,
  }
}
