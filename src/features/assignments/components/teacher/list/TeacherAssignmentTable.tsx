import { CalendarOutlined, FileTextOutlined, FormOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { teacherAssignmentWorkflowPath } from '@/shared/constants/routes'
import type { TeacherAssignmentSummary } from '../../../types/assignment.types'
import { AssignmentStatusBadge } from '../../common/AssignmentStatusBadge'

interface TeacherAssignmentTableProps {
  assignments: TeacherAssignmentSummary[]
}

function assignmentMeta(assignment: TeacherAssignmentSummary) {
  const parts = [assignment.isExam ? 'Kiểm tra' : 'Bài tập']
  if (assignment.isExam && assignment.durationMinutes) parts.push(`${assignment.durationMinutes} phút`)
  parts.push(assignment.deadline
    ? `Hạn ${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(assignment.deadline))}`
    : 'Không có hạn nộp')
  return parts.join(' · ')
}

function AssignmentRow({ assignment }: { assignment: TeacherAssignmentSummary }) {
  const draftHref = assignment.status === 'DRAFT' && assignment.importJobId
    ? teacherAssignmentWorkflowPath(assignment.importJobId, assignment.classId, 'editor')
    : null

  const body = <>
    <span className={`teacher-assignments__file-type${assignment.isExam ? ' is-exam' : ''}`}>
      {assignment.isExam ? <FormOutlined /> : <FileTextOutlined />}
    </span>
    <div className="teacher-assignments__assignment-copy">
      <strong title={assignment.title}>{assignment.title}</strong>
      <span>{assignmentMeta(assignment)}</span>
    </div>
    <div className="teacher-assignments__assignment-stats">
      <AssignmentStatusBadge status={assignment.status} />
      <span>{assignment.submittedCount}/{assignment.totalStudentCount} đã nộp</span>
      {assignment.needsGradingCount > 0 && <em>{assignment.needsGradingCount} cần chấm</em>}
    </div>
  </>

  if (draftHref) {
    return <Link className="teacher-assignments__assignment-row is-clickable" to={draftHref}>{body}</Link>
  }

  return <article className="teacher-assignments__assignment-row">{body}</article>
}

export function TeacherAssignmentTable({ assignments }: TeacherAssignmentTableProps) {
  const groups = Array.from(assignments.reduce((result, assignment) => {
    if (!assignment.sessionId) return result
    const current = result.get(assignment.sessionId) ?? {
      sessionId: assignment.sessionId,
      session: assignment.session,
      assignments: [] as TeacherAssignmentSummary[],
    }
    if (!current.session && assignment.session) current.session = assignment.session
    current.assignments.push(assignment)
    result.set(assignment.sessionId, current)
    return result
  }, new Map<string, {
    sessionId: string
    session: TeacherAssignmentSummary['session']
    assignments: TeacherAssignmentSummary[]
  }>()).values())
    .sort((left, right) => {
      const leftTime = left.session ? new Date(left.session.startDateTime).getTime() : 0
      const rightTime = right.session ? new Date(right.session.startDateTime).getTime() : 0
      return rightTime - leftTime
    })

  if (!groups.length) return <div className="teacher-assignments__empty">Chưa có bài tập nào gắn với buổi học.</div>

  return <div className="teacher-assignments__sessions">
    {groups.map(({ sessionId, session, assignments: sessionAssignments }) => {
      const lessonNumber = session?.lesson?.lessonNumber
      const sessionTitle = session?.lesson?.title
        ?? (session ? `Buổi học ngày ${new Intl.DateTimeFormat('vi-VN').format(new Date(session.startDateTime))}` : 'Buổi học — Chưa có thông tin lịch')
      const sessionTime = session
        ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))
        : null
      return <section className="teacher-assignments__session" key={sessionId}>
      <header>
        <span className={`teacher-assignments__session-badge${session ? ` is-${session.status.toLowerCase()}` : ''}`}>
          {lessonNumber ? `Buổi ${String(lessonNumber).padStart(2, '0')}` : 'Buổi học'}
        </span>
        <div><strong>{sessionTitle}</strong>{sessionTime && <small><CalendarOutlined /> {sessionTime}</small>}</div>
        <span>{sessionAssignments.length} bài tập</span>
      </header>
      <div>{sessionAssignments.map((assignment) => <AssignmentRow assignment={assignment} key={assignment.assignmentId} />)}</div>
    </section>
    })}
  </div>
}

export { AssignmentRow }
