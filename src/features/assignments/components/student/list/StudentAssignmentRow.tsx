import { ClockCircleOutlined } from '@ant-design/icons'
import { AssignmentStatusBadge } from '../../common/AssignmentStatusBadge'
import { assignmentTypePresentation, formatAssignmentDate, formatAssignmentTime } from '../../../utils/assignmentPresentation'
import type { StudentAssignmentListItem } from '../../../types/assignment.types'
import { AssignmentPrimaryAction } from './AssignmentPrimaryAction'

export function StudentAssignmentRow({ assignment, busy = false, onOpenAttempt }: { assignment: StudentAssignmentListItem; busy?: boolean; onOpenAttempt: (assignment: StudentAssignmentListItem) => void }) {
  const type = assignmentTypePresentation[assignment.type]
  const allStudentsCompleted = assignment.allStudentsCompleted !== false

  const canViewAttempt = allStudentsCompleted && (assignment.status === 'submitted' || assignment.status === 'graded')
  const isReviewAction = assignment.primaryAction === 'result' || assignment.primaryAction === 'score'
  const actionDisabled = isReviewAction && !canViewAttempt

  return (
    <article className="student-assignment-row" role="row">
      <div className="student-assignment-title-cell" role="cell"><span className={`assignment-type-icon tone-${type.tone}`}>{type.symbol}</span><strong>{assignment.title}</strong></div>
      <div role="cell"><strong>{assignment.sessionNumber != null ? `Buổi ${assignment.sessionNumber}` : 'Buổi học'}</strong><small>{assignment.topic}</small></div>
      <div className="student-assignment-deadline" role="cell"><strong>{formatAssignmentDate(assignment.deadline)}</strong><small>{formatAssignmentTime(assignment.deadline)}</small></div>
      <div role="cell"><span><ClockCircleOutlined /> {assignment.durationMinutes} phút</span></div>
      <div role="cell"><AssignmentStatusBadge status={assignment.status} /></div>
      <div role="cell">
        <AssignmentPrimaryAction
          action={assignment.primaryAction}
          busy={busy}
          disabled={actionDisabled}
          disabledReason={isReviewAction && !canViewAttempt ? 'Chỉ được xem lại bài làm khi tất cả học sinh đã hoàn thành' : undefined}
          onClick={() => onOpenAttempt(assignment)}
        />
      </div>
    </article>
  )
}
