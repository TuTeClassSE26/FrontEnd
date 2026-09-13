import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { getStudentAttemptResult, reportStudentViolation } from '@/features/submissions/api/studentAttempts.api'
import { mapStudentAttempt } from '@/features/submissions/services/studentAttemptMapper'
import type { StudentAttemptResponse } from '@/features/submissions/types/studentAttemptApi.types'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

const post = vi.mocked(apiClient.post)

describe('student anti-cheat API contract', () => {
  it('uses the server total even when browser storage contains a larger number', async () => {
    sessionStorage.setItem('tuteclass:violations-count:attempt', '999')
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: { violationCount: 2 } })
    expect((await getStudentAttemptResult('attempt')).violationCount).toBe(2)
    sessionStorage.removeItem('tuteclass:violations-count:attempt')
  })
  beforeEach(() => {
    post.mockReset()
  })

  it('posts violation reports with exact path, body, and Idempotency-Key header', async () => {
    post.mockResolvedValueOnce({
      data: {
        violationCount: 1,
        limit: null,
      counted: true,
      countedViolationId: 'v1',
        action: 'WARNING',
        sessionStatus: 'ACTIVE',
        submitReason: null,
      },
    })

    const body = {
      type: 'TAB_SWITCH' as const,
      incidentId: 'incident-123',
      clientOccurredAt: '2026-09-11T10:00:00.000Z',
    }
    const idempotencyKey = 'key-uuid-456'

    const result = await reportStudentViolation('attempt-1', body, idempotencyKey)

    expect(post).toHaveBeenCalledWith('/api/student/attempts/attempt-1/violations', body, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    })
    expect(result).toEqual({
      violationCount: 1,
      limit: null,
      counted: true,
      countedViolationId: 'v1',
      action: 'WARNING',
      sessionStatus: 'ACTIVE',
      submitReason: null,
    })
  })

  it('propagates API errors instead of producing mock counts', async () => {
    post.mockRejectedValueOnce(new Error('offline'))
    await expect(reportStudentViolation('real-attempt', { type: 'TAB_SWITCH', incidentId: 'i' }, 'key')).rejects.toThrow('offline')
  })

  it('maps Anti-Cheat session fields cleanly from StudentAttemptResponse to StudentAttempt', () => {
    const mockResponse: StudentAttemptResponse = {
      attemptId: 'att-1',
      examId: 'exam-1',
      examTitle: 'Bài thi Toán',
      startedAt: '2026-09-11T10:00:00Z',
      expiresAt: '2026-09-11T11:00:00Z',
      durationMinutes: 60,
      status: 'InProgress',
      sessionStatus: 'ACTIVE',
      submitReason: null,
      violationCount: 1,
      questions: [],
      savedAnswers: [],
    }

    const mapped = mapStudentAttempt(mockResponse, 'class-1')
    expect(mapped.violationCount).toBe(1)
    expect(mapped.sessionStatus).toBe('ACTIVE')
    expect(mapped.submitReason).toBeNull()
  })
})
