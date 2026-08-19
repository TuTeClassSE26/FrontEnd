import { describe, expect, it } from 'vitest'
import {
  normalizeApproveResponse,
  normalizeJoinRequestsList,
  normalizeRejectResponse,
} from '@/features/classes/api/classApprovals.api'

const actionResponse = {
  classId: 'class-1',
  studentId: 'student-1',
  classStudentId: 'class-student-1',
  enrollmentStatus: 'Pending' as const,
  joinedAt: '2026-08-19T02:00:00Z',
  updatedAt: '2026-08-19T02:01:00Z',
}

describe('class approval flow', () => {
  it('normalizes pending requests for presentation', () => {
    const result = normalizeJoinRequestsList({
      classId: ' class-1 ',
      className: ' Toán 9A ',
      items: [{
        studentId: 'student-1',
        fullName: 'Nguyen Van An',
        email: 'student@example.com',
        requestedAt: '2026-08-19T02:00:00Z',
        status: 'Pending',
      }],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    })

    expect(result.className).toBe('Toán 9A')
    expect(result.items[0]).toMatchObject({
      initials: 'NA',
      avatarUrl: null,
      status: 'Pending',
    })
  })

  it('forces successful action responses to their terminal states', () => {
    expect(normalizeApproveResponse(actionResponse).enrollmentStatus).toBe('Active')
    expect(normalizeRejectResponse(actionResponse).enrollmentStatus).toBe('Rejected')
  })

  it('rejects malformed request dates', () => {
    expect(() => normalizeJoinRequestsList({
      classId: 'class-1',
      className: 'Toán 9A',
      items: [{
        studentId: 'student-1',
        fullName: 'Nguyen Van An',
        email: 'student@example.com',
        requestedAt: 'not-a-date',
      }],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    })).toThrow('requestedAt')
  })
})
