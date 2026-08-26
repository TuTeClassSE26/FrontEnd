import { SearchOutlined } from '@ant-design/icons'
import type { StudentAssignmentFilter, StudentAssignmentSort } from '../../../types/assignment.types'

const filters: Array<{ value: StudentAssignmentFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'by_session', label: 'Theo buổi' },
  { value: 'multiple_choice', label: 'Trắc nghiệm' },
  { value: 'essay', label: 'Tự luận' },
  { value: 'submitted', label: 'Đã nộp' },
  { value: 'not_started', label: 'Chưa làm' },
]

interface Props {
  activeFilter: StudentAssignmentFilter
  searchText: string
  sortOrder: StudentAssignmentSort
  onFilterChange: (filter: StudentAssignmentFilter) => void
  onSearchChange: (value: string) => void
  onSortChange: (sort: StudentAssignmentSort) => void
}

export function StudentAssignmentFilters({ activeFilter, searchText, sortOrder, onFilterChange, onSearchChange, onSortChange }: Props) {
  return (
    <div className="student-assignment-toolbar">
      <div className="student-assignment-filter-list" aria-label="Lọc bài tập">
        {filters.map((filter) => <button key={filter.value} type="button" className={activeFilter === filter.value ? 'is-active' : ''} onClick={() => onFilterChange(filter.value)}>{filter.label}</button>)}
      </div>
      <div className="student-assignment-tools">
        <label className="student-assignment-search"><SearchOutlined /><input value={searchText} onChange={(event) => onSearchChange(event.target.value)} placeholder="Tìm bài tập..." aria-label="Tìm bài tập" /></label>
        <select value={sortOrder} onChange={(event) => onSortChange(event.target.value as StudentAssignmentSort)} aria-label="Sắp xếp bài tập">
          <option value="newest">Mới nhất</option>
          <option value="deadline_asc">Hạn nộp gần nhất</option>
          <option value="deadline_desc">Hạn nộp xa nhất</option>
          <option value="title">Tên bài tập</option>
        </select>
      </div>
    </div>
  )
}
