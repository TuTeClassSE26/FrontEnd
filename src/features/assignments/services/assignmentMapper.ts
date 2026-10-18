import type {
  AssignmentSessionSummary,
  TeacherAssignmentApiStatus,
  TeacherAssignmentListItemResponseDto,
  TeacherAssignmentStatus,
  TeacherAssignmentSummary,
} from '../types/assignment.types'

const statusMap: Record<TeacherAssignmentApiStatus, TeacherAssignmentStatus> = {
  Draft: 'DRAFT',
  Published: 'PUBLISHED',
  Closed: 'CLOSED',
}

function requireRecord(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(message)
  return value as Record<string, unknown>
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Phản hồi danh sách bài tập thiếu ${field}.`)
  return value
}

function nullableString(value: unknown, field: string): string | null {
  if (value === null) return null
  return requireString(value, field)
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`Phản hồi danh sách bài tập có ${field} không hợp lệ.`)
  return value
}

function requireNonNegativeInteger(value: unknown, field: string): number {
  if (!Number.isInteger(value) || Number(value) < 0) throw new Error(`Phản hồi danh sách bài tập có ${field} không hợp lệ.`)
  return Number(value)
}

function nullablePositiveInteger(value: unknown, field: string): number | null {
  if (value === null) return null
  if (!Number.isInteger(value) || Number(value) <= 0) throw new Error(`Phản hồi danh sách bài tập có ${field} không hợp lệ.`)
  return Number(value)
}

function optionalTitle(value: unknown, field: string): string | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') throw new Error(`Phản hồi danh sách bài tập có ${field} không hợp lệ.`)
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

function nullableDate(value: unknown, field: string): string | null {
  if (value === null) return null
  const date = requireString(value, field)
  if (Number.isNaN(Date.parse(date))) throw new Error(`Phản hồi danh sách bài tập có ${field} không hợp lệ.`)
  return date
}

function requireDate(value: unknown, field: string): string {
  const date = requireString(value, field)
  if (Number.isNaN(Date.parse(date))) throw new Error(`Phản hồi danh sách bài tập có ${field} không hợp lệ.`)
  return date
}

function mapSession(value: unknown, expectedSessionId: string | null): AssignmentSessionSummary | null {
  if (value === null) return null
  const raw = requireRecord(value, 'Thông tin buổi học trong danh sách bài tập không hợp lệ.')
  const sessionId = requireString(raw.sessionId, 'session.sessionId')
  if (expectedSessionId && expectedSessionId !== sessionId) throw new Error('Phản hồi Backend có sessionId không đồng nhất.')

  let lesson = null
  if (raw.lesson !== null) {
    const rawLesson = requireRecord(raw.lesson, 'Thông tin bài học trong danh sách bài tập không hợp lệ.')
    const lessonNumber = rawLesson.lessonNumber
    if (lessonNumber !== null && (!Number.isInteger(lessonNumber) || Number(lessonNumber) <= 0)) {
      throw new Error('Phản hồi danh sách bài tập có session.lesson.lessonNumber không hợp lệ.')
    }
    lesson = {
      lessonId: requireString(rawLesson.lessonId, 'session.lesson.lessonId'),
      lessonNumber: lessonNumber === null ? null : Number(lessonNumber),
      title: optionalTitle(rawLesson.title, 'session.lesson.title'),
    }
  }

  return {
    sessionId,
    startDateTime: requireDate(raw.startDateTime, 'session.startDateTime'),
    endDateTime: requireDate(raw.endDateTime, 'session.endDateTime'),
    status: requireString(raw.status, 'session.status'),
    lesson,
  }
}

export function mapTeacherAssignmentsResponse(value: unknown): TeacherAssignmentSummary[] {
  if (!Array.isArray(value)) throw new Error('Phản hồi danh sách bài tập không hợp lệ.')
  return value.map((item, index) => {
    const raw = requireRecord(item, `Bài tập tại vị trí ${index} không hợp lệ.`) as unknown as TeacherAssignmentListItemResponseDto
    const apiStatus = requireString(raw.status, `assignments[${index}].status`) as TeacherAssignmentApiStatus
    const status = statusMap[apiStatus]
    if (!status) throw new Error(`Bài tập tại vị trí ${index} có trạng thái không được hỗ trợ.`)
    const sessionId = nullableString(raw.sessionId, `assignments[${index}].sessionId`)
    const lessonId = nullableString(raw.lessonId, `assignments[${index}].lessonId`)
    const session = mapSession(raw.session, sessionId)
    if (lessonId && session?.lesson && lessonId !== session.lesson.lessonId) {
      throw new Error(`Bài tập tại vị trí ${index} có lessonId không đồng nhất.`)
    }
    return {
      assignmentId: requireString(raw.assignmentId, `assignments[${index}].assignmentId`),
      classId: requireString(raw.classId, `assignments[${index}].classId`),
      sessionId,
      lessonId,
      title: requireString(raw.title, `assignments[${index}].title`),
      assignmentType: nullableString(raw.assignmentType, `assignments[${index}].assignmentType`),
      isExam: requireBoolean(raw.isExam, `assignments[${index}].isExam`),
      description: nullableString(raw.description, `assignments[${index}].description`),
      deadline: nullableDate(raw.deadline, `assignments[${index}].deadline`),
      durationMinutes: nullablePositiveInteger(raw.durationMinutes, `assignments[${index}].durationMinutes`),
      allowLateSubmission: requireBoolean(raw.allowLateSubmission, `assignments[${index}].allowLateSubmission`),
      status,
      submittedCount: requireNonNegativeInteger(raw.submittedCount, `assignments[${index}].submittedCount`),
      totalStudentCount: requireNonNegativeInteger(raw.totalStudentCount, `assignments[${index}].totalStudentCount`),
      needsGradingCount: requireNonNegativeInteger(raw.needsGradingCount, `assignments[${index}].needsGradingCount`),
      session,
      importJobId: nullableString(raw.importJobId, `assignments[${index}].importJobId`),
    }
  })
}
