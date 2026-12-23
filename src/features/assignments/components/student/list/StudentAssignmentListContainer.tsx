import { Alert, Button, Spin } from 'antd'
import { useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { ClassMembersModal, useStudentClassSelection } from '@/features/enrollments'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useStudentAssignmentList } from '../../../hooks/student/useStudentAssignmentList'
import { useOpenStudentAssignment } from '../../../hooks/student/useOpenStudentAssignment'
import { StudentAssignmentListScreen } from './StudentAssignmentListScreen'
import '../../../assignments.css'

export function StudentAssignmentListContainer() {
  const [searchParams] = useSearchParams()
  const highlightedAssignmentId = searchParams.get('assignmentId')
  const classFlow = useStudentClassSelection()
  const assignmentFlow = useStudentAssignmentList(classFlow.selectedClassId, highlightedAssignmentId)
  const openAssignment = useOpenStudentAssignment()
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
      busyAssignmentId={openAssignment.busyAssignmentId}
      highlightedAssignmentId={highlightedAssignmentId}
      onOpenMembers={() => setMembersOpen(true)}
      onOpenAttempt={(assignment) => { void openAssignment.open(assignment) }}
    />
    <ClassMembersModal
      classId={classFlow.selectedClassId}
      open={isMembersOpen}
      onClose={() => setMembersOpen(false)}
    />
  </>
  )
}
