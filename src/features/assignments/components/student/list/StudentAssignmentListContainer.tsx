import { Alert, Button, Spin } from 'antd'
import { useStudentClassSelection } from '@/features/enrollments'
import { useStudentAssignmentList } from '../../../hooks/student/useStudentAssignmentList'
import { StudentAssignmentListScreen } from './StudentAssignmentListScreen'
import '../../../assignments.css'
import { useNavigate } from 'react-router-dom'
import { studentAttemptPath } from '@/shared/constants/routes'
import { ensureMockAttempt } from '@/features/submissions/services/mockAttemptStorage'

export function StudentAssignmentListContainer() {
  const navigate = useNavigate()
  const classFlow = useStudentClassSelection()
  const classIndex = Math.max(0, classFlow.classes.findIndex((item) => item.classId === classFlow.selectedClassId))
  const assignmentFlow = useStudentAssignmentList(classFlow.selectedClassId, classIndex)

  if (classFlow.query.isLoading && !classFlow.query.data) return <main className="student-assignment-state"><Spin size="large" /><span>Đang tải danh sách lớp...</span></main>
  if (classFlow.query.isError && !classFlow.query.data) return <main className="student-assignment-state"><Alert type="error" showIcon title="Không thể tải danh sách lớp" action={<Button onClick={() => void classFlow.query.refetch()}>Thử lại</Button>} /></main>
  if (!classFlow.selectedClass || !classFlow.selectedClassId) return <main className="student-assignment-state"><Alert type="info" showIcon title="Bạn chưa tham gia lớp học nào" description="Tham gia một lớp học để xem bài tập được giao." /></main>

  return (
    <StudentAssignmentListScreen
      selectedClass={classFlow.selectedClass}
      selectedClassId={classFlow.selectedClassId}
      filteredClasses={classFlow.filteredClasses}
      classFilter={classFlow.filter}
      isClassDrawerOpen={classFlow.isClassDrawerOpen}
      onOpenClasses={classFlow.openClassDrawer}
      onCloseClasses={classFlow.closeClassDrawer}
      onSelectClass={classFlow.selectClass}
      onCycleClassFilter={classFlow.cycleFilter}
      assignmentFlow={assignmentFlow}
      onOpenAttempt={(assignment) => {
        if (assignment.primaryAction !== 'start' && assignment.primaryAction !== 'continue') return
        const attemptId = assignment.attemptId ?? `attempt-${assignment.assignmentId}`
        ensureMockAttempt({ attemptId, assignmentId: assignment.assignmentId, classId: assignment.classId, durationMinutes: assignment.durationMinutes })
        navigate(studentAttemptPath(assignment.assignmentId, attemptId, assignment.classId))
      }}
    />
  )
}
