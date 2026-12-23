import type {
  PublishedExamResponseDto,
  PublishAssignmentResponse,
} from '../types/assignmentPublication.types'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMPTY_UUID = '00000000-0000-0000-0000-000000000000'
const TIMEZONE_PATTERN = /(z|[+-]\d{2}:\d{2})$/i

function isUuid(value: unknown): value is string {
  return typeof value === 'string'
    && value.toLowerCase() !== EMPTY_UUID
    && UUID_PATTERN.test(value)
}

function isIsoDateTime(value: unknown): value is string {
  return typeof value === 'string'
    && TIMEZONE_PATTERN.test(value)
    && Number.isFinite(Date.parse(value))
}

export function mapPublishedExamResponse(value: unknown): PublishAssignmentResponse {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Phản hồi xuất bản bài kiểm tra không hợp lệ.')
  }
  const raw = value as PublishedExamResponseDto
  if (!isUuid(raw.examId)
    || !isUuid(raw.classId)
    || !isUuid(raw.sessionId)
    || !isIsoDateTime(raw.deadline)
    || raw.status !== 'Published'
    || (raw.durationMinutes !== null
      && (!Number.isInteger(raw.durationMinutes) || raw.durationMinutes <= 0))) {
    throw new Error('Phản hồi xuất bản bài kiểm tra không hợp lệ.')
  }

  return {
    assignmentId: raw.examId,
    classId: raw.classId,
    sessionId: raw.sessionId,
    deadline: raw.deadline,
    durationMinutes: raw.durationMinutes,
    status: 'PUBLISHED',
  }
}
