import { BarChartOutlined, EyeOutlined, FormOutlined, PlayCircleOutlined } from '@ant-design/icons'
import { assignmentActionLabels } from '../../../utils/assignmentPresentation'
import type { AssignmentPrimaryAction as Action } from '../../../types/assignment.types'

const icons = { start: <FormOutlined />, continue: <PlayCircleOutlined />, result: <EyeOutlined />, score: <BarChartOutlined />, none: null }

export function AssignmentPrimaryAction({ action, onClick }: { action: Action; onClick?: () => void }) {
  const enabled = action === 'start' || action === 'continue'
  return <button type="button" className="student-assignment-action" disabled={!enabled} title={enabled ? assignmentActionLabels[action] : 'Tính năng sẽ được triển khai ở bước tiếp theo'} onClick={onClick}>{icons[action]} {assignmentActionLabels[action]}</button>
}
