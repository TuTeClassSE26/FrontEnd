import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import { AssignmentEmptyState } from '../../common/AssignmentEmptyState'
import type { StudentAssignmentListItem } from '../../../types/assignment.types'
import { StudentAssignmentRow } from './StudentAssignmentRow'

interface Props {
  items: StudentAssignmentListItem[]
  filteredCount: number
  currentPage: number
  totalPages: number
  pageSize: number
  onPageChange: (page: number) => void
  onOpenAttempt: (assignment: StudentAssignmentListItem) => void
  busyAssignmentId: string | null
  highlightedAssignmentId?: string | null
}

export function StudentAssignmentTable({ items, filteredCount, currentPage, totalPages, pageSize, onPageChange, onOpenAttempt, busyAssignmentId, highlightedAssignmentId }: Props) {
  const start = filteredCount ? (currentPage - 1) * pageSize + 1 : 0
  const end = Math.min(currentPage * pageSize, filteredCount)
  return (
    <section className="student-assignment-table" role="table" aria-label="Danh sách bài tập">
      <div className="student-assignment-table-inner">
        <div className="student-assignment-table-head" role="row"><span>Bài tập</span><span>Buổi / Chủ đề</span><span>Hạn nộp</span><span>Thời lượng</span><span>Trạng thái</span><span>Thao tác</span></div>
        <div className="student-assignment-table-body">{items.length ? items.map((item) => <StudentAssignmentRow key={item.assignmentId} assignment={item} busy={busyAssignmentId === item.assignmentId} highlighted={highlightedAssignmentId === item.assignmentId} onOpenAttempt={onOpenAttempt} />) : <AssignmentEmptyState description="Không có bài tập phù hợp." />}</div>
      </div>
      <footer className="student-assignment-pagination"><span>Hiển thị {start} - {end} của {filteredCount} bài tập</span><div><button type="button" aria-label="Trang trước" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}><LeftOutlined /></button><strong>{currentPage}</strong><button type="button" aria-label="Trang sau" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}><RightOutlined /></button></div></footer>
    </section>
  )
}
