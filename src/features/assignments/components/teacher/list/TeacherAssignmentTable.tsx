import { CalendarOutlined, FileTextOutlined, FormOutlined } from '@ant-design/icons'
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
  return <article className="teacher-assignments__assignment-row">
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
  </article>
}

export function TeacherAssignmentTable({ assignments }: TeacherAssignmentTableProps) {
  const groups = Array.from(assignments.reduce((result, assignment) => {
    const lesson = assignment.lesson
    if (!lesson) return result
    const current = result.get(lesson.lessonId) ?? { lesson, assignments: [] as TeacherAssignmentSummary[] }
    current.assignments.push(assignment)
    result.set(lesson.lessonId, current)
    return result
  }, new Map<string, { lesson: NonNullable<TeacherAssignmentSummary['lesson']>; assignments: TeacherAssignmentSummary[] }>()).values())
    .sort((left, right) => right.lesson.lessonNumber - left.lesson.lessonNumber)

  if (!groups.length) return <div className="teacher-assignments__empty">Chưa có bài tập nào gắn với buổi học.</div>

  return <div className="teacher-assignments__sessions">
    {groups.map(({ lesson, assignments: lessonAssignments }) => <section className="teacher-assignments__session" key={lesson.lessonId}>
      <header>
        <span className={`teacher-assignments__session-badge is-${lesson.status.toLowerCase()}`}>Buổi {String(lesson.lessonNumber).padStart(2, '0')}</span>
        <div><strong>{lesson.title}</strong><small><CalendarOutlined /> {lesson.startsAt ? new Intl.DateTimeFormat('vi-VN').format(new Date(lesson.startsAt)) : 'Chưa lên lịch'}</small></div>
        <span>{lessonAssignments.length} bài tập</span>
      </header>
      <div>{lessonAssignments.map((assignment) => <AssignmentRow assignment={assignment} key={assignment.assignmentId} />)}</div>
    </section>)}
  </div>
}

export { AssignmentRow }
