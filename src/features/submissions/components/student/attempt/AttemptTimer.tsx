import { ClockCircleOutlined } from '@ant-design/icons'
import { formatRemainingTime } from '../../../utils/attemptTime'

export function AttemptTimer({ remainingSeconds }: { remainingSeconds: number }) {
  return <aside className={`attempt-timer${remainingSeconds <= 300 ? ' is-warning' : ''}`}><ClockCircleOutlined /><div><span>Thời gian còn lại</span><strong>{formatRemainingTime(remainingSeconds)}</strong></div></aside>
}
