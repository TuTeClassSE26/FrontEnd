import { describe, expect, it } from 'vitest'
import { mapTeacherAssignmentsResponse } from '@/features/assignments/services/assignmentMapper'
import type { TeacherAssignmentListItemResponseDto } from '@/features/assignments/types/assignment.types'

function assignmentDto(overrides: Partial<TeacherAssignmentListItemResponseDto> = {}): TeacherAssignmentListItemResponseDto {
  return {
    assignmentId: 'assignment-1',
    classId: 'class-1',
    sessionId: 'session-1',
    lessonId: null,
    title: 'Đề kiểm tra Toán',
    assignmentType: 'Exam',
    isExam: true,
    description: 'Đề thi chính thức',
    deadline: '2026-08-30T03:00:00Z',
    durationMinutes: 45,
    allowLateSubmission: false,
    status: 'Published',
    submittedCount: 3,
    totalStudentCount: 20,
    needsGradingCount: 1,
    session: {
      sessionId: 'session-1',
      startDateTime: '2026-08-30T01:00:00Z',
      endDateTime: '2026-08-30T03:00:00Z',
      status: 'Scheduled',
      lesson: null,
    },
    importJobId: null,
    ...overrides,
  }
}

describe('assignmentMapper', () => {
  it('maps Backend statuses and nested sessions without inventing a lesson number', () => {
    const result = mapTeacherAssignmentsResponse([
      assignmentDto({ status: 'Draft' }),
      assignmentDto({ assignmentId: 'assignment-2', status: 'Published' }),
      assignmentDto({ assignmentId: 'assignment-3', status: 'Closed' }),
      assignmentDto({
        assignmentId: 'assignment-4',
        lessonId: 'lesson-1',
        session: {
          sessionId: 'session-1',
          startDateTime: '2026-08-30T01:00:00Z',
          endDateTime: '2026-08-30T03:00:00Z',
          status: 'Completed',
          lesson: { lessonId: 'lesson-1', lessonNumber: null, title: 'Hàm số bậc hai' },
        },
      }),
    ])

    expect(result.map((item) => item.status)).toEqual(['DRAFT', 'PUBLISHED', 'CLOSED', 'PUBLISHED'])
    expect(result[0].session?.lesson).toBeNull()
    expect(result[3].session?.lesson).toEqual({ lessonId: 'lesson-1', lessonNumber: null, title: 'Hàm số bậc hai' })
  })

  it('keeps unnamed lessons with their ID and accepts a named lesson in the same list', () => {
    const [unnamed, named] = mapTeacherAssignmentsResponse([
      assignmentDto({
        lessonId: 'lesson-1',
        session: {
          sessionId: 'session-1',
          startDateTime: '2026-08-30T01:00:00Z',
          endDateTime: '2026-08-30T03:00:00Z',
          status: 'Scheduled',
          lesson: { lessonId: 'lesson-1', lessonNumber: null, title: null },
        },
      }),
      assignmentDto({
        assignmentId: 'assignment-2',
        lessonId: 'lesson-2',
        session: {
          sessionId: 'session-1',
          startDateTime: '2026-08-30T01:00:00Z',
          endDateTime: '2026-08-30T03:00:00Z',
          status: 'Scheduled',
          lesson: { lessonId: 'lesson-2', lessonNumber: null, title: 'Hàm số' },
        },
      }),
    ])
    expect(unnamed.session?.lesson).toEqual({ lessonId: 'lesson-1', lessonNumber: null, title: null })
    expect(named.session?.lesson?.title).toBe('Hàm số')
  })

  it('keeps top-level sessionId when legacy nested session data is unavailable', () => {
    const [result] = mapTeacherAssignmentsResponse([assignmentDto({ session: null })])
    expect(result.sessionId).toBe('session-1')
    expect(result.session).toBeNull()
  })

  it('maps importJobId for draft resume links', () => {
    const [result] = mapTeacherAssignmentsResponse([
      assignmentDto({ status: 'Draft', importJobId: 'ffffffff-ffff-ffff-ffff-ffffffffff01' }),
    ])
    expect(result.importJobId).toBe('ffffffff-ffff-ffff-ffff-ffffffffff01')
    expect(result.status).toBe('DRAFT')
  })

  it('rejects malformed or inconsistent Backend responses', () => {
    expect(() => mapTeacherAssignmentsResponse({})).toThrow(/không hợp lệ/i)
    expect(() => mapTeacherAssignmentsResponse([assignmentDto({ status: 'Unknown' as 'Published' })])).toThrow(/trạng thái/i)
    expect(() => mapTeacherAssignmentsResponse([assignmentDto({
      session: {
        sessionId: 'different-session',
        startDateTime: '2026-08-30T01:00:00Z',
        endDateTime: '2026-08-30T03:00:00Z',
        status: 'Scheduled',
        lesson: null,
      },
    })])).toThrow(/sessionId không đồng nhất/i)
  })
})
