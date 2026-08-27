import { FileTextOutlined } from '@ant-design/icons'
import { Empty } from 'antd'

export function AssignmentEmptyState({ description }: { description?: string } = {}) {
  if (description) {
    return (
      <div className="student-assignment-empty">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description} />
      </div>
    )
  }

  return (
    <div className="teacher-assignments__empty">
      <FileTextOutlined />
      <strong>Chưa có bài tập</strong>
      <p>Hãy tạo bài tập đầu tiên cho lớp này.</p>
    </div>
  )
}
