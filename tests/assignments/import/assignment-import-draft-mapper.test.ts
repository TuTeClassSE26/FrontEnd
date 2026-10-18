import { describe, expect, it } from 'vitest'
import { mapTeacherExamImportDraftsResponse } from '@/features/assignments/services/assignmentImportDraftMapper'

const draft = {
  jobId: 'job-1',
  classId: 'class-1',
  sessionId: 'session-1',
  examName: 'Đề Toán',
  status: 'ReviewRequired',
  createdAt: '2026-09-05T01:30:00Z',
  session: {
    sessionId: 'session-1',
    startDateTime: '2026-09-08T01:00:00Z',
    endDateTime: '2026-09-08T02:30:00Z',
    status: 'Scheduled',
    lesson: null,
  },
}

describe('Exam Import draft mapper', () => {
  it('maps ReviewRequired and Verified drafts without creating Assignment fields', () => {
    const result = mapTeacherExamImportDraftsResponse([draft, { ...draft, jobId: 'job-2', status: 'Verified' }])
    expect(result).toHaveLength(2)
    expect(result[0]).toEqual(draft)
    expect(result[0]).not.toHaveProperty('assignmentId')
    expect(result[0]).not.toHaveProperty('submittedCount')
  })

  it('keeps a lesson when the backend omits an empty lesson title', () => {
    const [result] = mapTeacherExamImportDraftsResponse([{
      ...draft,
      session: {
        ...draft.session,
        lesson: { lessonId: 'lesson-1', lessonNumber: null, title: null },
      },
    }])

    expect(result.session?.lesson).toEqual({ lessonId: 'lesson-1', lessonNumber: null, title: null })
  })

  it('rejects unsupported statuses and inconsistent sessions', () => {
    expect(() => mapTeacherExamImportDraftsResponse([{ ...draft, status: 'Processing' }])).toThrow(/trạng thái/)
    expect(() => mapTeacherExamImportDraftsResponse([{
      ...draft,
      session: { ...draft.session, sessionId: 'another-session' },
    }])).toThrow(/không đồng nhất/)
  })
})
