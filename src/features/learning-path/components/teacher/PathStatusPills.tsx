import type { ReactNode } from 'react'
import { CheckCircleFilled, ClockCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import { Tooltip } from 'antd'
import type { LearningPathTracking } from '../../types/learningPathApi.types'

/** One pill per schedule state: icon + short text, coloured by meaning (the brand accent stays on actions). */
function Pill({ tone, icon, children }: { tone: 'ok' | 'late' | 'fail' | 'muted'; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={`lp-pill is-${tone}`}>
      {icon}
      {children}
    </span>
  )
}

function scheduleTag(row: LearningPathTracking) {
  switch (row.summary.status) {
    case 'DRAFT':
      return <Pill tone="muted">Chưa công bố</Pill>
    case 'COMPLETED':
      return <Pill tone="ok" icon={<CheckCircleFilled />}>Đã xong</Pill>
    case 'ARCHIVED':
      return <Pill tone="muted">Đã lưu trữ</Pill>
    default:
      return row.behindActivities > 0 ? (
        <Pill tone="late" icon={<ClockCircleFilled />}>Chậm {row.behindActivities} hoạt động</Pill>
      ) : (
        <Pill tone="ok" icon={<CheckCircleFilled />}>Đúng tiến độ</Pill>
      )
  }
}

/** The "Trạng thái" cell of a path: schedule state, plus the failed-checkpoint pill when there is one. */
export function PathStatusPills({ row }: { row: LearningPathTracking }) {
  return (
    <span className="lp-live-tags lp-mgr-status">
      {(row.failedCheckpoints === 0 || row.behindActivities > 0) && scheduleTag(row)}
      {row.failedCheckpoints > 0 && (
        <Tooltip title="Không đạt checkpoint sau số lần làm cho phép; hệ thống đã thêm buổi bổ sung.">
          <span>
            <Pill tone="fail" icon={<CloseCircleFilled />}>Trượt {row.failedCheckpoints} checkpoint</Pill>
          </span>
        </Tooltip>
      )}
    </span>
  )
}
