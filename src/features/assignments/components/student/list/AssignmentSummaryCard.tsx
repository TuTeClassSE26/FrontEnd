import { FileDoneOutlined } from '@ant-design/icons'

export function AssignmentSummaryCard({ total }: { total: number }) {
  return (
    <aside className="student-assignment-summary" aria-label={`Tổng ${total} bài tập`}>
      <span><FileDoneOutlined /></span>
      <div><small>Tổng bài tập</small><strong>{total} bài</strong></div>
    </aside>
  )
}
