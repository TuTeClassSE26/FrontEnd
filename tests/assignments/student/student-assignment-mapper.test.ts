import { describe, expect, it } from 'vitest'
import { getMockAssignments } from '@/mocks/assignments/assignments.mock-data'
import { getMockStudentAssignmentStates } from '@/mocks/assignments/studentAssignmentState.mock-data'
import { mapStudentExam, mapStudentAssignments } from '@/features/assignments/services/studentAssignmentMapper'

describe('student assignment mapper', () => {
  it('keeps the reusable assignment core separate from student state', () => {
    const assignments = getMockAssignments(0, 'class-real')
    expect(assignments[0]).not.toHaveProperty('attemptId')
    expect(assignments[0]).not.toHaveProperty('submissionId')
    expect(assignments[0]).not.toHaveProperty('score')
    expect(assignments.every((item) => item.classId === 'class-real')).toBe(true)
  })

  it('joins student state and resolves the primary action', () => {
    const items = mapStudentAssignments(getMockAssignments(0, 'class-1'), getMockStudentAssignmentStates(0))
    expect(items.find((item) => item.status === 'in_progress')).toMatchObject({ primaryAction: 'continue', attemptId: 'attempt-math-quadratic' })
    expect(items.find((item) => item.status === 'graded')).toMatchObject({ primaryAction: 'score', score: 8.5 })
  })

  it('maps backend exam state and keeps classId for class filtering', () => {
    const item = mapStudentExam({
      examId: 'exam-1',
      classId: 'class-1',
      name: 'Midterm',
      description: null,
      className: '10A',
      subjectName: 'Math',
      questionCount: 20,
      durationMinutes: 45,
      totalScore: 10,
      availableFrom: '2026-08-26T00:00:00Z',
      availableUntil: '2026-08-28T00:00:00Z',
      attemptStatus: 'InProgress',
      latestAttemptId: 'attempt-1',
    }, Date.parse('2026-08-27T00:00:00Z'))

    expect(item).toMatchObject({
      assignmentId: 'exam-1',
      classId: 'class-1',
      status: 'in_progress',
      primaryAction: 'continue',
      attemptId: 'attempt-1',
    })
  })

  it('derives locked and expired states from backend availability', () => {
    const base = {
      examId: 'exam-1', classId: 'class-1', name: 'Exam', description: null,
      className: '10A', subjectName: 'Math', questionCount: 1, durationMinutes: 15,
      totalScore: 10, attemptStatus: 'NotStarted' as const, latestAttemptId: null,
    }
    expect(mapStudentExam({ ...base, availableFrom: '2026-08-28T00:00:00Z', availableUntil: null }, Date.parse('2026-08-27T00:00:00Z')).status).toBe('locked')
    expect(mapStudentExam({ ...base, availableFrom: '2026-08-25T00:00:00Z', availableUntil: '2026-08-26T00:00:00Z' }, Date.parse('2026-08-27T00:00:00Z')).status).toBe('expired')
  })

  it('maps an in-progress exam after deadline with attemptId to submitted status and result action', () => {
    const base = {
      examId: 'exam-1', classId: 'class-1', name: 'Exam', description: null,
      className: '10A', subjectName: 'Math', questionCount: 1, durationMinutes: 15,
      totalScore: 10, attemptStatus: 'InProgress' as const, latestAttemptId: 'attempt-1',
    }
    const result = mapStudentExam({ ...base, availableFrom: '2026-08-25T00:00:00Z', availableUntil: '2026-08-26T00:00:00Z' }, Date.parse('2026-08-27T00:00:00Z'))
    expect(result.status).toBe('submitted')
    expect(result.primaryAction).toBe('result')
  })
})
