import { describe, expect, it } from 'vitest'
import { resolveStudentExamAction } from '@/features/assignments/services/studentAssignmentAction'

const now = Date.parse('2026-08-27T08:00:00Z')

describe('student assignment action resolver', () => {
  it.each([
    ['NotStarted', 'not_started', 'start'],
    ['InProgress', 'in_progress', 'continue'],
    ['Submitted', 'submitted', 'result'],
    ['Graded', 'graded', 'score'],
    ['Expired', 'expired', 'none'],
  ] as const)('maps %s to %s/%s', (attemptStatus, status, primaryAction) => {
    expect(resolveStudentExamAction({
      attemptStatus,
      availableFrom: '2026-08-27T07:00:00Z',
      availableUntil: '2026-08-27T09:00:00Z',
      now,
    })).toEqual({ status, primaryAction })
  })

  it('locks a not-started exam before its opening time', () => {
    expect(resolveStudentExamAction({
      attemptStatus: 'NotStarted',
      availableFrom: '2026-08-27T09:00:00Z',
      availableUntil: null,
      now,
    })).toEqual({ status: 'locked', primaryAction: 'none' })
  })

  it('expires a not-started exam after its deadline', () => {
    expect(resolveStudentExamAction({
      attemptStatus: 'NotStarted',
      availableFrom: '2026-08-27T06:00:00Z',
      availableUntil: '2026-08-27T07:00:00Z',
      now,
    })).toEqual({ status: 'expired', primaryAction: 'none' })
  })

  it('maps an in-progress exam after deadline with an attempt to submitted and result action', () => {
    expect(resolveStudentExamAction({
      attemptStatus: 'InProgress',
      availableFrom: '2026-08-27T06:00:00Z',
      availableUntil: '2026-08-27T07:00:00Z',
      hasAttempt: true,
      now,
    })).toEqual({ status: 'submitted', primaryAction: 'result' })
  })

  it('allows viewing attempt results when attempt status is expired but an attempt exists', () => {
    expect(resolveStudentExamAction({
      attemptStatus: 'Expired',
      availableFrom: '2026-08-27T06:00:00Z',
      availableUntil: '2026-08-27T07:00:00Z',
      hasAttempt: true,
      now,
    })).toEqual({ status: 'expired', primaryAction: 'result' })
  })
})
