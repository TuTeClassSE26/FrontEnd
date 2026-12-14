import { SearchOutlined } from '@ant-design/icons'
import type { AssignmentGradingScreenProps } from '../../types/assignmentGradingScreen.types'
import { statusLabel } from '../../utils/teacherGradingDisplay'

export function GradingStudentList({
  props,
}: {
  props: AssignmentGradingScreenProps
}) {
  const selectedStudent = props.selectedStudent
  const totalCount = props.data.students.length
  const gradedCount = props.data.students.filter(
    (student) => student.status === 'graded',
  ).length
  const needsGradingCount = props.data.students.filter(
    (student) => student.status === 'needs_grading' || student.status === 'late',
  ).length
  const progressPercent = totalCount > 0 ? Math.round((gradedCount / totalCount) * 100) : 0

  return (
    <aside className="assignment-grading__students">
      <div className="assignment-grading__students-head">
        {totalCount > 0 ? (
          <div
            className="assignment-grading__grading-progress"
            role="progressbar"
            aria-label="Tiến độ chấm bài"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={gradedCount}
          >
            <p>
              <span>Đã chấm</span>
              <b>
                {gradedCount}/{totalCount}
              </b>
            </p>
            <i>
              <span style={{ width: `${progressPercent}%` }} />
            </i>
          </div>
        ) : null}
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
            {needsGradingCount > 0 ? (
              <small aria-hidden>{needsGradingCount}</small>
            ) : null}
          </button>
        </div>
      </div>
      <div className="assignment-grading__student-list">
        {props.visibleStudents.length === 0 ? (
          <p className="assignment-grading__student-list-empty">
            {totalCount === 0
              ? 'Chưa có bài nộp'
              : props.filter === 'needs_grading' && !props.search.trim()
                ? 'Đã chấm xong tất cả bài nộp'
                : 'Không tìm thấy học sinh phù hợp'}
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
                <strong title={student.name}>{student.name}</strong>
              </div>
              <em className={`is-${student.status}`}>{statusLabel(student)}</em>
            </button>
          ))
        )}
      </div>
    </aside>
  )
}
