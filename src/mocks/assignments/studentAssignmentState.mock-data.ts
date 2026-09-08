import type { StudentAssignmentState } from '@/features/assignments/types/assignment.types'

const stateGroups: readonly (readonly StudentAssignmentState[])[] = [
  [
    { assignmentId: 'math-linear', status: 'not_started' },
    { assignmentId: 'math-quadratic', status: 'in_progress', attemptId: 'attempt-math-quadratic', startedAt: '2026-08-25T09:00:00+07:00' },
    { assignmentId: 'math-midterm', status: 'submitted', submissionId: 'submission-math-midterm', submittedAt: '2026-08-25T10:00:00+07:00' },
    { assignmentId: 'math-quick-test', status: 'graded', submissionId: 'submission-math-quick-test', submittedAt: '2026-08-24T08:15:00+07:00', score: 8.5, maxScore: 10, allowViewScore: true, allStudentsCompleted: true },
    { assignmentId: 'math-geometry', status: 'not_started' },
  ],
  [
    { assignmentId: 'language-reading', status: 'not_started' },
    { assignmentId: 'language-essay', status: 'submitted', submissionId: 'submission-language-essay', submittedAt: '2026-08-25T19:00:00+07:00' },
    { assignmentId: 'language-vocabulary', status: 'graded', submissionId: 'submission-language-vocabulary', score: 9, maxScore: 10, allowViewScore: true, allStudentsCompleted: true },
  ],
]

export function getMockStudentAssignmentStates(groupIndex: number): StudentAssignmentState[] {
  return [...(stateGroups[groupIndex % stateGroups.length] ?? [])]
}
