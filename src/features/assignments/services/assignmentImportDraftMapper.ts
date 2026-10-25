import type {
  TeacherExamImportDraft,
  TeacherExamImportDraftResponseDto,
  TeacherExamImportDraftStatus,
} from '../types/assignmentImport.types'

const supportedStatuses = new Set<TeacherExamImportDraftStatus>(['ReviewRequired', 'Verified'])

function record(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(message)
  return value as Record<string, unknown>
}

function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Phản hồi danh sách đề nháp thiếu ${field}.`)
  return value
}

function date(value: unknown, field: string): string {
  const result = text(value, field)
  if (Number.isNaN(Date.parse(result))) throw new Error(`Phản hồi danh sách đề nháp có ${field} không hợp lệ.`)
  return result
}

function optionalTitle(value: unknown): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') throw new Error('Phản hồi danh sách đề nháp có session.lesson.title không hợp lệ.')
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

function nullableLesson(value: unknown) {
  if (value === null) return null
  const raw = record(value, 'Thông tin bài học của đề nháp không hợp lệ.')
  const lessonNumber = raw.lessonNumber
  if (lessonNumber !== null && (!Number.isInteger(lessonNumber) || Number(lessonNumber) <= 0)) {
    throw new Error('Phản hồi danh sách đề nháp có session.lesson.lessonNumber không hợp lệ.')
  }
  return {
    lessonId: text(raw.lessonId, 'session.lesson.lessonId'),
    lessonNumber: lessonNumber === null ? null : Number(lessonNumber),
    title: optionalTitle(raw.title),
  }
}

export function mapTeacherExamImportDraftsResponse(value: unknown): TeacherExamImportDraft[] {
  if (!Array.isArray(value)) throw new Error('Phản hồi danh sách đề nháp không hợp lệ.')

  return value.map((item, index) => {
    const raw = record(item, `Đề nháp tại vị trí ${index} không hợp lệ.`) as unknown as TeacherExamImportDraftResponseDto
    const status = text(raw.status, `drafts[${index}].status`) as TeacherExamImportDraftStatus
    if (!supportedStatuses.has(status)) throw new Error(`Đề nháp tại vị trí ${index} có trạng thái không được hỗ trợ.`)
    const sessionId = text(raw.sessionId, `drafts[${index}].sessionId`)
    let session = null
    if (raw.session !== null) {
      const rawSession = record(raw.session, 'Thông tin buổi học của đề nháp không hợp lệ.')
      const nestedSessionId = text(rawSession.sessionId, 'session.sessionId')
      if (nestedSessionId !== sessionId) throw new Error('Phản hồi đề nháp có sessionId không đồng nhất.')
      session = {
        sessionId: nestedSessionId,
        startDateTime: date(rawSession.startDateTime, 'session.startDateTime'),
        endDateTime: date(rawSession.endDateTime, 'session.endDateTime'),
        status: text(rawSession.status, 'session.status'),
        lesson: nullableLesson(rawSession.lesson),
      }
    }

    return {
      jobId: text(raw.jobId, `drafts[${index}].jobId`),
      classId: text(raw.classId, `drafts[${index}].classId`),
      sessionId,
      examName: text(raw.examName, `drafts[${index}].examName`),
      status,
      createdAt: date(raw.createdAt, `drafts[${index}].createdAt`),
      session,
    }
  })
}
