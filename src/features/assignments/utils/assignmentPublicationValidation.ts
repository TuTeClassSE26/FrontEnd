import type { ScheduleSessionDto } from '@/features/schedules'
import type {
  AssignmentPublicationDraft,
  AssignmentPublicationErrors,
  PublishAssignmentInput,
} from '../types/assignmentPublication.types'

export type { AssignmentPublicationErrors } from '../types/assignmentPublication.types'

export function getAvailablePublicationSessions(sessions: ScheduleSessionDto[], classId: string, now = Date.now()) {
  return sessions
    .filter((session) => session.classId === classId
      && session.status === 'Scheduled'
      && new Date(session.startDateTime).getTime() > now)
    .sort((left, right) => new Date(left.startDateTime).getTime() - new Date(right.startDateTime).getTime())
}

export function validateAssignmentPublicationDraft(
  draft: AssignmentPublicationDraft,
  sessions: ScheduleSessionDto[],
  now = Date.now(),
): AssignmentPublicationErrors {
  const errors: AssignmentPublicationErrors = {}
  if (!draft.sessionId || !sessions.some((session) => session.sessionId === draft.sessionId)) {
    errors.sessionId = 'Vui lòng chọn một buổi học đang hoạt động.'
  }
  const deadlineTime = draft.deadline ? new Date(draft.deadline).getTime() : Number.NaN
  if (!draft.deadline) errors.deadline = 'Vui lòng chọn hạn làm bài.'
  else if (!Number.isFinite(deadlineTime) || deadlineTime <= now) errors.deadline = 'Hạn làm bài phải ở tương lai.'
  if (draft.durationMinutes !== null
    && (!Number.isInteger(draft.durationMinutes) || draft.durationMinutes <= 0)) {
    errors.durationMinutes = 'Thời lượng phải là số phút nguyên dương hoặc để trống.'
  }
  if (draft.examName !== undefined) {
    const examName = draft.examName.trim()
    if (!examName) errors.examName = 'Vui lòng nhập tiêu đề.'
    else if (examName.length > 255) errors.examName = 'Tiêu đề không được vượt quá 255 ký tự.'
  }
  return errors
}

export function toPublishAssignmentInput(draft: AssignmentPublicationDraft): PublishAssignmentInput {
  return {
    sessionId: draft.sessionId,
    deadline: draft.deadline!,
    durationMinutes: draft.durationMinutes,
    examName: draft.examName?.trim() || undefined,
  }
}
