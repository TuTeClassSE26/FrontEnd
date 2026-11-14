import { Button } from 'antd'
import { TeamOutlined } from '@ant-design/icons'
import { StudentClassSwitcher, type StudentClassFilter, type StudentClassSummary } from '@/features/enrollments'
import type { useStudentAssignmentList } from '../../../hooks/student/useStudentAssignmentList'
import { AssignmentSummaryCard } from './AssignmentSummaryCard'
import { AssignmentViewTabs } from './AssignmentViewTabs'
import { StudentAssignmentFilters } from './StudentAssignmentFilters'
import { StudentAssignmentTable } from './StudentAssignmentTable'
import type { StudentAssignmentListItem } from '../../../types/assignment.types'

type AssignmentFlow = ReturnType<typeof useStudentAssignmentList>

interface Props {
  selectedClass: StudentClassSummary
  selectedClassId: string
  filteredClasses: StudentClassSummary[]
  classFilter: StudentClassFilter
  isClassDrawerOpen: boolean
  onOpenClasses: () => void
  onCloseClasses: () => void
  onSelectClass: (classId: string) => void
  onCycleClassFilter: () => void
  assignmentFlow: AssignmentFlow
  onOpenAttempt: (assignment: StudentAssignmentListItem) => void
  busyAssignmentId: string | null
  highlightedAssignmentId?: string | null
  onOpenMembers?: () => void
}

export function StudentAssignmentListScreen({ selectedClass, selectedClassId, filteredClasses, classFilter, isClassDrawerOpen, onOpenClasses, onCloseClasses, onSelectClass, onCycleClassFilter, assignmentFlow, onOpenAttempt, busyAssignmentId, highlightedAssignmentId, onOpenMembers }: Props) {
  return (
    <main className="student-assignment-page">
      <header className="student-assignment-page__header">
        <div>
          <StudentClassSwitcher
            heading="Bài tập lớp"
            subtitle="Theo dõi bài tập được giao, làm bài, nộp bài và xem kết quả giáo viên chấm."
            classes={filteredClasses}
            selected={selectedClass}
            selectedId={selectedClassId}
            filter={classFilter}
            isOpen={isClassDrawerOpen}
            onOpen={onOpenClasses}
            onClose={onCloseClasses}
            onSelect={onSelectClass}
            onCycleFilter={onCycleClassFilter}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {onOpenMembers && (
            <Button
              icon={<TeamOutlined />}
              onClick={onOpenMembers}
              className="student-assignment-members-btn"
            >
              Thành viên lớp
            </Button>
          )}
          <AssignmentSummaryCard total={assignmentFlow.totalAssignments} />
        </div>
      </header>

      <section className="student-assignment-board">
        <AssignmentViewTabs activeTab={assignmentFlow.activeTab} onChange={assignmentFlow.setActiveTab} />
        <StudentAssignmentFilters
          activeFilter={assignmentFlow.activeFilter}
          searchText={assignmentFlow.searchText}
          sortOrder={assignmentFlow.sortOrder}
          onFilterChange={assignmentFlow.setActiveFilter}
          onSearchChange={assignmentFlow.setSearchText}
          onSortChange={assignmentFlow.setSortOrder}
        />
        <StudentAssignmentTable
          items={assignmentFlow.visibleAssignments}
          filteredCount={assignmentFlow.filteredCount}
          currentPage={assignmentFlow.currentPage}
          totalPages={assignmentFlow.totalPages}
          pageSize={assignmentFlow.pageSize}
          onPageChange={assignmentFlow.setCurrentPage}
          onOpenAttempt={onOpenAttempt}
          busyAssignmentId={busyAssignmentId}
          highlightedAssignmentId={highlightedAssignmentId}
        />
      </section>
    </main>
  )
}
