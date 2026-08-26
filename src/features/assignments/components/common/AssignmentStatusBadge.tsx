import type { TeacherAssignmentStatus } from '../../types/assignment.types'

const labels: Record<TeacherAssignmentStatus, string> = {
  DRAFT: 'Bản nháp',
  PUBLISHED: 'Đã giao',
  CLOSED: 'Đã đóng',
}

export function AssignmentStatusBadge({ status }: { status: TeacherAssignmentStatus }) {
  return <span className={`assignment-status-badge is-${status.toLowerCase()}`}>{labels[status]}</span>
}
