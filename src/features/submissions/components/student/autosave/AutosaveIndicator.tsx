import { CheckCircleOutlined, CloudSyncOutlined, WarningOutlined } from '@ant-design/icons'
import type { AutosaveStatus } from '../../../hooks/student/useAutosaveAnswers'

export function AutosaveIndicator({ status }: { status: AutosaveStatus }) {
  const content = status === 'saving' ? <><CloudSyncOutlined spin /> Đang lưu đáp án...</> : status === 'error' ? <><WarningOutlined /> Lưu đáp án thất bại</> : <><CheckCircleOutlined /> Đã lưu đáp án</>
  return <span className={`attempt-autosave is-${status}`}>{content}</span>
}
