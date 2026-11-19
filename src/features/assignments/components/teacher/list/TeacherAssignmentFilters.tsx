import { FilterOutlined, SortAscendingOutlined } from '@ant-design/icons'
import { Select } from 'antd'

interface TeacherAssignmentFiltersProps {
  status: string
  sort: string
  onStatusChange: (value: string) => void
  onSortChange: (value: string) => void
}

export function TeacherAssignmentFilters(props: TeacherAssignmentFiltersProps) {
  return <div className="teacher-assignments__filters">
    <Select prefix={<FilterOutlined />} aria-label="Lọc bài tập" value={props.status} onChange={props.onStatusChange} options={[
      { value: 'all', label: 'Tất cả trạng thái' },
      { value: 'draft', label: 'Bản nháp' },
      { value: 'published', label: 'Đã giao' },
      { value: 'needs-grading', label: 'Cần chấm' },
      { value: 'missing', label: 'Có học sinh chưa nộp' },
      // { value: 'closed', label: 'Đã đóng' },
      // { value: 'deleted', label: 'Đã xóa' },
    ]} />
    {props.status !== 'deleted' && <Select prefix={<SortAscendingOutlined />} aria-label="Sắp xếp bài tập" value={props.sort} onChange={props.onSortChange} options={[
      { value: 'newest', label: 'Buổi mới nhất' },
      { value: 'deadline', label: 'Hạn gần nhất' },
      { value: 'name', label: 'Tên A–Z' },
    ]} />}
  </div>
}
