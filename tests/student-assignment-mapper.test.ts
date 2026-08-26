import { describe, expect, it } from 'vitest'
import { getMockAssignments } from '@/mocks/assignments/assignments.mock-data'
import { getMockStudentAssignmentStates } from '@/mocks/assignments/studentAssignmentState.mock-data'
import { mapStudentAssignments } from '@/features/assignments/services/studentAssignmentMapper'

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
})
