import { FileDoneOutlined, WarningOutlined } from '@ant-design/icons'
import { Tag } from 'antd'
import { AutosaveIndicator } from '../autosave/AutosaveIndicator'
import type { AutosaveStatus } from '../../../hooks/student/useAutosaveAnswers'

export function AttemptHeader({
  answered,
  total,
  autosaveStatus,
  violationCount = 0,
}: {
  answered: number
  total: number
  autosaveStatus: AutosaveStatus
  violationCount?: number
}) {
  const percent = total ? Math.round((answered / total) * 100) : 0
  return (
    <header className="attempt-panel-header">
      <strong>
        <FileDoneOutlined /> Đang làm bài
      </strong>
      <div className="attempt-progress">
        {violationCount > 0 && (
          <Tag color="error" icon={<WarningOutlined />}>
            Vi phạm: {violationCount}
          </Tag>
        )}
        <AutosaveIndicator status={autosaveStatus} />
        <span>
          Đã làm {answered}/{total} câu
        </span>
        <i>
          <b style={{ width: `${percent}%` }} />
        </i>
      </div>
    </header>
  )
}

