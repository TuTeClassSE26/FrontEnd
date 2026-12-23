import { EyeOutlined, FileTextOutlined, FormOutlined, PlayCircleOutlined } from '@ant-design/icons'
import { assignmentActionLabels } from '../../../utils/assignmentPresentation'
import type { AssignmentPrimaryAction as Action } from '../../../types/assignment.types'

const icons = { start: <FormOutlined />, continue: <PlayCircleOutlined />, result: <EyeOutlined />, score: <FileTextOutlined />, none: null }

interface Props {
  action: Action
  busy?: boolean
  disabled?: boolean
  disabledReason?: string
  onClick?: () => void
}

export function AssignmentPrimaryAction({ action, busy = false, disabled = false, disabledReason, onClick }: Props) {
  const enabled = action !== 'none' && !busy && !disabled
  const label = assignmentActionLabels[action]
  const titleText = !enabled
    ? (disabledReason || (busy ? 'Đang xử lý...' : 'Tính năng chưa khả dụng'))
    : label

  return (
    <button
      type="button"
      className="student-assignment-action"
      disabled={!enabled}
      title={titleText}
      onClick={onClick}
    >
      {icons[action]} {label}
    </button>
  )
}
