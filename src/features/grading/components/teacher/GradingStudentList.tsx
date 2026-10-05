import { SearchOutlined } from '@ant-design/icons'
import type { AssignmentGradingScreenProps } from '../../types/assignmentGradingScreen.types'
import { statusLabel } from '../../utils/teacherGradingDisplay'

export function GradingStudentList({
  props,
}: {
  props: AssignmentGradingScreenProps
}) {
  const selectedStudent = props.selectedStudent

  return (
    <aside className="assignment-grading__students">
      <div className="assignment-grading__students-head">
        <label>
          <SearchOutlined />
          <input
            value={props.search}
            onChange={(event) => props.onSearchChange(event.target.value)}
            placeholder="Tìm học sinh..."
          />
        </label>
        <div>
          <button
            type="button"
            className={props.filter === 'all' ? 'is-active' : ''}
            onClick={() => props.onFilterChange('all')}
          >
            Tất cả
          </button>
          <button
            type="button"
            className={
              props.filter === 'needs_grading'
                ? 'is-active is-warning'
                : 'is-warning'
            }
            onClick={() => props.onFilterChange('needs_grading')}
          >
            Cần chấm
          </button>
        </div>
      </div>
      <div className="assignment-grading__student-list">
        {props.visibleStudents.length === 0 ? (
          <p className="assignment-grading__student-list-empty">
            Chưa có bài nộp
          </p>
        ) : (
          props.visibleStudents.map((student) => (
            <button
              type="button"
              key={student.studentId}
              className={
                student.studentId === selectedStudent?.studentId
                  ? 'is-active'
                  : ''
              }
              onClick={() => props.onSelectStudent(student.studentId)}
            >
              <span style={{ background: student.color }}>
                {student.initials}
              </span>
              <div>
                <strong>{student.name}</strong>
                <small>Nộp: {student.submittedAt}</small>
              </div>
              <em className={`is-${student.status}`}>{statusLabel(student)}</em>
            </button>
          ))
        )}
      </div>
    </aside>
  )
}
