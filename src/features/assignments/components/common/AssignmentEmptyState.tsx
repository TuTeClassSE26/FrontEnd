import { Empty } from 'antd'

export function AssignmentEmptyState({ description }: { description: string }) {
  return <div className="student-assignment-empty"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description} /></div>
}
