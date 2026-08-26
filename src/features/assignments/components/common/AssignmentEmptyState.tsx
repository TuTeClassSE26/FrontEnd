import { FileTextOutlined } from '@ant-design/icons'

export function AssignmentEmptyState() {
  return <div className="teacher-assignments__empty"><FileTextOutlined /><strong>Chưa có bài tập</strong><p>Hãy tạo bài tập đầu tiên cho lớp này.</p></div>
}
