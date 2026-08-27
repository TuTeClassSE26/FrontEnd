import { FileDoneOutlined } from '@ant-design/icons'
import { AutosaveIndicator } from '../autosave/AutosaveIndicator'
import type { AutosaveStatus } from '../../../hooks/student/useAutosaveAnswers'

export function AttemptHeader({ answered, total, autosaveStatus }: { answered: number; total: number; autosaveStatus: AutosaveStatus }) {
  const percent = total ? Math.round(answered / total * 100) : 0
  return <header className="attempt-panel-header"><strong><FileDoneOutlined /> Đang làm bài</strong><div className="attempt-progress"><AutosaveIndicator status={autosaveStatus} /><span>Đã làm {answered}/{total} câu</span><i><b style={{ width: `${percent}%` }} /></i></div></header>
}
