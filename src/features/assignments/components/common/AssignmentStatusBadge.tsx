import { assignmentStatusPresentation } from '../../utils/assignmentPresentation'
import type { StudentAssignmentStatus, TeacherAssignmentStatus } from '../../types/assignment.types'

const teacherLabels: Record<TeacherAssignmentStatus, string> = {
  DRAFT: 'Bản nháp',
  PUBLISHED: 'Đã giao',
  CLOSED: 'Đã đóng',
}

const teacherStatuses = new Set<string>(['DRAFT', 'PUBLISHED', 'CLOSED'])

export function AssignmentStatusBadge({
  status,
}: {
  status: TeacherAssignmentStatus | StudentAssignmentStatus
}) {
  if (teacherStatuses.has(status)) {
    const teacherStatus = status as TeacherAssignmentStatus
    return (
      <span className={`assignment-status-badge is-${teacherStatus.toLowerCase()}`}>
        {teacherLabels[teacherStatus]}
      </span>
    )
  }

  const presentation = assignmentStatusPresentation[status as StudentAssignmentStatus]
  return (
    <span className={`student-assignment-status tone-${presentation.tone}`}>
      {presentation.label}
    </span>
  )
}
