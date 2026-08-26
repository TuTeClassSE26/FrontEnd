import { assignmentStatusPresentation } from '../../utils/assignmentPresentation'
import type { StudentAssignmentStatus } from '../../types/assignment.types'

export function AssignmentStatusBadge({ status }: { status: StudentAssignmentStatus }) {
  const presentation = assignmentStatusPresentation[status]
  return <span className={`student-assignment-status tone-${presentation.tone}`}>{presentation.label}</span>
}
