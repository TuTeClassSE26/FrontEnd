import type { Assignment, AssignmentPrimaryAction, StudentAssignmentListItem, StudentAssignmentState } from '../types/assignment.types'

const actionByStatus: Record<StudentAssignmentState['status'], AssignmentPrimaryAction> = {
  not_started: 'start',
  in_progress: 'continue',
  submitted: 'result',
  graded: 'score',
  expired: 'none',
  locked: 'none',
}

export function mapStudentAssignments(assignments: readonly Assignment[], states: readonly StudentAssignmentState[]): StudentAssignmentListItem[] {
  const stateByAssignment = new Map(states.map((state) => [state.assignmentId, state]))
  return assignments.map((assignment) => {
    const state = stateByAssignment.get(assignment.assignmentId) ?? { assignmentId: assignment.assignmentId, status: 'not_started' as const }
    return { ...assignment, ...state, primaryAction: actionByStatus[state.status] }
  })
}
