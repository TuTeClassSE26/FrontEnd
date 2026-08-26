import { CheckSquareOutlined, StarOutlined } from '@ant-design/icons'
import type { AssignmentViewTab } from '../../../types/assignment.types'

interface Props {
  activeTab: AssignmentViewTab
  onChange: (tab: AssignmentViewTab) => void
}

export function AssignmentViewTabs({ activeTab, onChange }: Props) {
  return (
    <div className="student-assignment-tabs" role="tablist" aria-label="Chế độ xem bài tập">
      <button type="button" role="tab" aria-selected={activeTab === 'assigned'} className={activeTab === 'assigned' ? 'is-active' : ''} onClick={() => onChange('assigned')}><CheckSquareOutlined /> Bài tập được giao</button>
      <button type="button" role="tab" aria-selected={activeTab === 'grades'} className={activeTab === 'grades' ? 'is-active' : ''} onClick={() => onChange('grades')}><StarOutlined /> Xem điểm</button>
    </div>
  )
}
