import { describe, expect, it } from 'vitest'
import { mapAssignmentPublicationError } from '@/features/assignments/services/assignmentPublicationErrorMapper'
import { mapPublishedExamResponse } from '@/features/assignments/services/assignmentPublicationMapper'
import type { PublishedExamResponseDto } from '@/features/assignments/types/assignmentPublication.types'

const response: PublishedExamResponseDto = {
  jobId: '11111111-1111-1111-1111-111111111111',
  examId: '22222222-2222-2222-2222-222222222222',
  examName: 'Kiểm tra Đại số',
  classId: '33333333-3333-3333-3333-333333333333',
  sessionId: '44444444-4444-4444-4444-444444444444',
  deadline: '2099-09-10T10:30:00.000Z',
  durationMinutes: 45,
  questionCount: 20,
  totalScore: 10,
  status: 'Published',
  publishedAt: '2099-09-01T10:30:00.000Z',
}

function backendError(code: string) {
  return { isAxiosError: true, response: { data: { code } } }
}

describe('assignment publication mappers', () => {
  it('maps the Backend publish response and preserves a null duration', () => {
    expect(mapPublishedExamResponse(response)).toEqual({
      assignmentId: response.examId,
      classId: response.classId,
      sessionId: response.sessionId,
      deadline: response.deadline,
      durationMinutes: 45,
      status: 'PUBLISHED',
    })
    expect(mapPublishedExamResponse({ ...response, durationMinutes: null }).durationMinutes).toBeNull()
  })

  it.each([
    ['empty response', null],
    ['missing exam id', { examId: '' }],
    ['empty class id', { classId: '00000000-0000-0000-0000-000000000000' }],
    ['invalid session id', { sessionId: 'session-1' }],
    ['deadline without timezone', { deadline: '2099-09-10T10:30:00' }],
    ['invalid deadline', { deadline: 'not-a-date' }],
    ['invalid duration', { durationMinutes: 0 }],
    ['unexpected status', { status: 'Draft' }],
  ])('rejects %s', (_, override) => {
    const value = override === null ? null : { ...response, ...override }
    expect(() => mapPublishedExamResponse(value)).toThrow('Phản hồi xuất bản bài kiểm tra không hợp lệ.')
  })

  it.each([
    ['INVALID_SESSION', 'sessionId'],
    ['SESSION_NOT_FOUND', 'sessionId'],
    ['SESSION_CLASS_MISMATCH', 'sessionId'],
    ['SESSION_NOT_AVAILABLE', 'sessionId'],
    ['INVALID_DEADLINE', 'deadline'],
    ['INVALID_DURATION', 'durationMinutes'],
  ])('maps Backend code %s to %s', (code, field) => {
    const mapped = mapAssignmentPublicationError(backendError(code))
    expect(mapped?.fieldErrors[field as keyof typeof mapped.fieldErrors]).toEqual(expect.any(String))
  })

  it('only requests a calendar refresh for an unavailable session', () => {
    expect(mapAssignmentPublicationError(backendError('SESSION_NOT_AVAILABLE'))).toMatchObject({
      clearSelectedSession: true,
      refreshSessions: true,
    })
    expect(mapAssignmentPublicationError(backendError('INVALID_STATE_TRANSITION'))).toBeNull()
  })
})
