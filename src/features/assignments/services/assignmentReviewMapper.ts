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
  if (normalized.includes('formula') || normalized.includes('normaliz') || normalized.includes('risk') || normalized.includes('structure') || normalized.includes('ai')) return 'AI_PROCESSING'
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
    examName: metadata?.examName?.trim() || 'Đề đang xử lý', classId: metadata?.classId?.trim() || '',
    errorCode: raw.error?.code ?? null, errorMessage: raw.error?.message ?? null,
  }
}

function mapIssue(issue: ExamImportReviewIssueResponseDto, index: number, questionId: string | null): AssignmentReviewIssue {
  const normalized = issue.severity.toUpperCase()
  return {
    issueId: `${questionId ?? 'global'}:${issue.code}:${issue.field ?? ''}:${index}`, questionId,
    severity: normalized === 'ERROR' || normalized === 'INFO' ? normalized : 'WARNING', message: issue.message,
  }
}

export function mapAssignmentQuestionResponse(value: unknown): AssignmentQuestion {
  const raw = requireObject(value, 'Phản hồi câu hỏi không hợp lệ.') as unknown as ExamImportReviewQuestionResponseDto
  if (!Array.isArray(raw.choices) || !Array.isArray(raw.reviewIssues)) throw new Error('Phản hồi câu hỏi thiếu choices hoặc reviewIssues.')
  return {
    questionId: requireString(raw.questionId, 'questionId'),
    type: raw.questionType === 'MCQ' ? 'MULTIPLE_CHOICE' : 'ESSAY',
    content: requireString(raw.content, 'content'), score: Number(raw.score), orderIndex: Number(raw.orderIndex),
    options: raw.choices.map((choice, index) => ({
      optionId: requireString(choice.optionId, `choices[${index}].optionId`), content: choice.content,
      isCorrect: Boolean(choice.isCorrect), orderIndex: Number(choice.orderIndex),
    })),
    explanation: raw.explanation ?? null, reviewIssues: raw.reviewIssues,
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
    originalFileName: metadata?.originalFileName ?? '', previewPdfUrl: raw.previewUrl,
    questions: raw.questions.map(mapAssignmentQuestionResponse),
    reviewIssues: [
      ...raw.reviewIssues.map((issue, index) => mapIssue(issue, index, null)),
      ...raw.questions.flatMap((question) => question.reviewIssues.map((issue, index) => mapIssue(issue, index, question.questionId))),
    ],
  }
}
