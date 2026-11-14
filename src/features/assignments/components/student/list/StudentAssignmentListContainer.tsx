import { Alert, Button, Spin, message } from 'antd'
import { useMutation } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useRef, useState } from 'react'
import axios from 'axios'
import { ClassMembersModal, useStudentClassSelection } from '@/features/enrollments'
import { startStudentAttempt } from '@/features/submissions'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { studentAttemptPath, studentAttemptResultPath } from '@/shared/constants/routes'
import { useStudentAssignmentList } from '../../../hooks/student/useStudentAssignmentList'
import { StudentAssignmentListScreen } from './StudentAssignmentListScreen'
import '../../../assignments.css'

export function StudentAssignmentListContainer() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const highlightedAssignmentId = searchParams.get('assignmentId')
  const classFlow = useStudentClassSelection()
  const assignmentFlow = useStudentAssignmentList(classFlow.selectedClassId, highlightedAssignmentId)
  const startMutation = useMutation({ mutationFn: startStudentAttempt })
  const startingExamsRef = useRef(new Set<string>())
  const [busyAssignmentId, setBusyAssignmentId] = useState<string | null>(null)
  const [isMembersOpen, setMembersOpen] = useState(false)

  if (classFlow.query.isLoading && !classFlow.query.data) return <main className="student-assignment-state"><Spin size="large" /><span>Đang tải danh sách lớp...</span></main>
  if (classFlow.query.isError && !classFlow.query.data) return <main className="student-assignment-state"><Alert type="error" showIcon title="Không thể tải danh sách lớp" action={<Button onClick={() => void classFlow.query.refetch()}>Thử lại</Button>} /></main>
  if (!classFlow.selectedClass || !classFlow.selectedClassId) return <main className="student-assignment-state"><Alert type="info" showIcon title="Bạn chưa tham gia lớp học nào" description="Tham gia một lớp học để xem bài tập được giao." /></main>
  if (assignmentFlow.query.isLoading) return <main className="student-assignment-state"><Spin size="large" /><span>Đang tải danh sách bài thi...</span></main>
  if (assignmentFlow.query.isError) return <main className="student-assignment-state"><Alert type="error" showIcon title="Không thể tải danh sách bài thi" description={getApiErrorMessage(assignmentFlow.query.error)} action={<Button onClick={() => void assignmentFlow.query.refetch()}>Thử lại</Button>} /></main>

  return (
    <>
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
      busyAssignmentId={busyAssignmentId}
      highlightedAssignmentId={highlightedAssignmentId}
      onOpenMembers={() => setMembersOpen(true)}
      onOpenAttempt={async (assignment) => {
        if (assignment.primaryAction === 'result' || assignment.primaryAction === 'score') {
          if (assignment.attemptId) navigate(studentAttemptResultPath(assignment.attemptId, assignment.classId))
          return
        }
        if (assignment.primaryAction !== 'start' && assignment.primaryAction !== 'continue') return
        if (startingExamsRef.current.has(assignment.assignmentId)) return
        startingExamsRef.current.add(assignment.assignmentId)
        setBusyAssignmentId(assignment.assignmentId)
        try {
          if (typeof document !== 'undefined' && document.documentElement.requestFullscreen && !document.fullscreenElement) {
            void document.documentElement.requestFullscreen().catch(() => {})
          }
          const attemptId = assignment.primaryAction === 'continue' && assignment.attemptId
            ? assignment.attemptId
            : (await startMutation.mutateAsync(assignment.assignmentId)).attemptId
          navigate(studentAttemptPath(assignment.assignmentId, attemptId, assignment.classId))
        } catch (error) {
          if (axios.isAxiosError(error) && error.response?.status === 409) await assignmentFlow.query.refetch()
          message.error(getApiErrorMessage(error, 'Không thể bắt đầu bài thi.'))
        } finally {
          startingExamsRef.current.delete(assignment.assignmentId)
          setBusyAssignmentId((current) => current === assignment.assignmentId ? null : current)
        }
      }}
    />
    <ClassMembersModal
      classId={classFlow.selectedClassId}
      open={isMembersOpen}
      onClose={() => setMembersOpen(false)}
    />
  </>
  )
}
