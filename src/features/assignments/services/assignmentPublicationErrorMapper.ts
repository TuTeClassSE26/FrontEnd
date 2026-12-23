import axios from 'axios'
import type { AssignmentPublicationErrors } from '../types/assignmentPublication.types'

interface PublicationErrorPayload {
  code?: unknown
}

export interface AssignmentPublicationErrorMapping {
  fieldErrors: AssignmentPublicationErrors
  clearSelectedSession: boolean
  refreshSessions: boolean
}

const SESSION_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  INVALID_SESSION: 'Buổi học không hợp lệ. Vui lòng chọn lại.',
  SESSION_NOT_FOUND: 'Không tìm thấy buổi học đã chọn. Vui lòng chọn lại.',
  SESSION_CLASS_MISMATCH: 'Buổi học phải thuộc đúng lớp của đề kiểm tra.',
  SESSION_NOT_AVAILABLE: 'Buổi học không còn khả dụng. Vui lòng chọn buổi khác.',
}

export function mapAssignmentPublicationError(error: unknown): AssignmentPublicationErrorMapping | null {
  if (!axios.isAxiosError<PublicationErrorPayload>(error)) return null
  const code = typeof error.response?.data?.code === 'string' ? error.response.data.code : ''

  if (SESSION_ERROR_MESSAGES[code]) {
    return {
      fieldErrors: { sessionId: SESSION_ERROR_MESSAGES[code] },
      clearSelectedSession: code === 'SESSION_NOT_AVAILABLE',
      refreshSessions: code === 'SESSION_NOT_AVAILABLE',
    }
  }
  if (code === 'INVALID_DEADLINE') {
    return {
      fieldErrors: { deadline: 'Hạn làm bài phải ở thời điểm tương lai.' },
      clearSelectedSession: false,
      refreshSessions: false,
    }
  }
  if (code === 'INVALID_DURATION') {
    return {
      fieldErrors: { durationMinutes: 'Thời lượng phải là số phút nguyên dương hoặc để trống.' },
      clearSelectedSession: false,
      refreshSessions: false,
    }
  }
  return null
}
