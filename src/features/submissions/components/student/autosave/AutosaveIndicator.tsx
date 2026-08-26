import { CheckCircleOutlined, CloudSyncOutlined, WarningOutlined } from '@ant-design/icons'
import type { AutosaveStatus } from '../../../hooks/student/useAutosaveAnswers'

export function AutosaveIndicator({ status }: { status: AutosaveStatus }) {
  const content = status === 'saving' ? <><CloudSyncOutlined spin /> Đang lưu...</> : status === 'error' ? <><WarningOutlined /> Lưu thất bại</> : <><CheckCircleOutlined /> Đã tự động lưu</>
  return <span className={`attempt-autosave is-${status}`}>{content}</span>
}
