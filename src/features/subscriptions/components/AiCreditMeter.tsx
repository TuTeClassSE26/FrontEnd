import { Progress } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { subscriptionsApi } from '../api/subscriptions.api'

const credits = (value: number) => value.toLocaleString('vi-VN')

/** AI credits left in the teacher's current subscription period. */
export function AiCreditMeter() {
  const { data } = useQuery({ queryKey: ['subscriptions', 'ai-credits'], queryFn: subscriptionsApi.aiCredits })
  if (!data) return null

  const spent = data.used + data.reserved
  const percent = data.limit > 0 ? Math.min(100, Math.round((spent / data.limit) * 100)) : 100
  return (
    <div className="subscriptions__credits" aria-label="Điểm AI của chu kỳ gói">
      <div className="subscriptions__credits-head">
        <span>Điểm AI còn lại</span>
        <strong>{credits(data.available)} / {credits(data.limit)}</strong>
      </div>
      <Progress percent={percent} showInfo={false} strokeColor="#ff8a0b" status={data.available === 0 ? 'exception' : 'normal'} />
      <p>
        Đã dùng {credits(data.used)} điểm{data.reserved > 0 ? ` · ${credits(data.reserved)} điểm đang được giữ cho tác vụ AI đang chạy` : ''}.
        Điểm dùng chung cho cả chu kỳ gói.
      </p>
    </div>
  )
}
