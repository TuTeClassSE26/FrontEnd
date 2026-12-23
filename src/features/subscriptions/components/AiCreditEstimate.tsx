import { Alert } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { subscriptionsApi } from '../api/subscriptions.api'
import type { AiCreditEstimate as AiCreditEstimateData, AiCreditFeature } from '../types/subscription.types'

const credits = (value: number) => value.toLocaleString('vi-VN')

/** Estimated AI credits for a feature, refreshed (debounced) as `units` changes. */
export function useAiCreditEstimate(feature: AiCreditFeature, units: number) {
  const debouncedUnits = useDebounce(units, 400)
  const query = useQuery({
    queryKey: ['subscriptions', 'ai-credits', 'estimate', feature, debouncedUnits],
    queryFn: () => subscriptionsApi.estimateAiCredits(feature, debouncedUnits),
    enabled: debouncedUnits > 0,
    staleTime: 15_000,
  })
  const data = debouncedUnits > 0 ? query.data : undefined
  return {
    estimate: data,
    /** True only once the API confirmed the balance cannot cover the estimate. */
    insufficient: data ? data.available === null || data.available < data.estimatedCredits : false,
  }
}

export function AiCreditEstimate({ estimate }: { estimate: AiCreditEstimateData | undefined }) {
  if (!estimate) return null

  if (estimate.available === null) {
    return (
      <Alert
        type="warning"
        showIcon
        message="Cần gói Tháng hoặc Năm còn hiệu lực để dùng AI."
        description={<Link to={ROUTES.teacherSubscriptions}>Xem các gói dịch vụ</Link>}
      />
    )
  }

  if (estimate.available < estimate.estimatedCredits) {
    return (
      <Alert
        type="warning"
        showIcon
        message={`Không đủ điểm AI: cần khoảng ${credits(estimate.estimatedCredits)} điểm, còn ${credits(estimate.available)} điểm.`}
        description={<>Giảm số câu, chờ các tác vụ AI đang chạy hoàn tất hoặc <Link to={ROUTES.teacherSubscriptions}>mua thêm điểm AI</Link> (cộng ngay vào gói đang dùng).</>}
      />
    )
  }

  return (
    <Alert
      type="info"
      showIcon
      message={`Ước tính khoảng ${credits(estimate.estimatedCredits)} điểm AI · còn ${credits(estimate.available)} điểm`}
      description="Điểm được giữ trước khi tạo đề và trừ theo lượng AI thực tế, có thể chênh lệch một chút."
    />
  )
}
