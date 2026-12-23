import { describe, expect, it } from 'vitest'
import { getMockAssignments } from '@/mocks/assignments/assignments.mock-data'
import { getMockStudentAssignmentStates } from '@/mocks/assignments/studentAssignmentState.mock-data'
import { mapStudentAssignments } from '@/features/assignments/services/studentAssignmentMapper'
import { filterAssignments, paginateAssignments, searchAssignments, sortAssignments } from '@/features/assignments/utils/assignmentFilters'

const items = mapStudentAssignments(getMockAssignments(0, 'class-1'), getMockStudentAssignmentStates(0))

describe('student assignment list operations', () => {
  it('filters by student state and assignment type', () => {
    expect(filterAssignments(items, 'not_started')).toHaveLength(5)
    expect(filterAssignments(items, 'submitted').map((item) => item.status)).toEqual(['submitted', 'graded'])
    expect(filterAssignments(items, 'essay')).toHaveLength(1)
  })

  it('searches Vietnamese text without diacritics', () => {
    expect(searchAssignments(items, 'ham so').map((item) => item.assignmentId)).toContain('math-linear')
  })

  it('sorts and paginates without mutating the source', () => {
    const original = items.map((item) => item.assignmentId)
    const sorted = sortAssignments(items, 'deadline_asc')
    expect(Date.parse(sorted[0].deadline)).toBeLessThanOrEqual(Date.parse(sorted.at(-1)!.deadline))
    expect(paginateAssignments(sorted, 1, 2)).toHaveLength(2)
    expect(items.map((item) => item.assignmentId)).toEqual(original)
  })
})
