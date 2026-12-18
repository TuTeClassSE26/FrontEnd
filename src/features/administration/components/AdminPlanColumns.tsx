import { Progress, Tag, Tooltip, Typography } from 'antd'
import type { AdminPlanFilter, AdminUser } from '../types/admin.types'
import { PLAN_NAMES } from '../utils/planNames'

export const PLAN_FILTER_OPTIONS: Array<{ value: AdminPlanFilter; label: string }> = [
  { value: 'all', label: 'Tất cả gói' },
  { value: 'Free', label: 'Miễn phí' },
  { value: 'Monthly', label: 'Gói Tháng' },
  { value: 'Yearly', label: 'Gói Năm' },
  { value: 'ExpiringSoon', label: 'Sắp hết hạn (7 ngày)' },
  { value: 'LowCredits', label: 'Sắp hết điểm AI (dưới 20%)' },
]

const PLAN_COLORS: Record<string, string> = { Free: 'default', Monthly: 'blue', Yearly: 'purple' }
const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days until `endsAt` (rounded up), never negative. */
export function daysLeft(endsAt: string, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / DAY_MS))
}

/** Share of the period's credits that are still free, 0-100. */
export function creditPercentLeft(limit: number, available: number): number {
  if (limit <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((available / limit) * 100)))
}

export function PlanTag({ planCode }: { planCode: string | null | undefined }) {
  if (!planCode) return <span>—</span>
  return <Tag color={PLAN_COLORS[planCode] ?? 'default'}>{PLAN_NAMES[planCode] ?? planCode}</Tag>
}

/** Remaining days of the running plan; flags the last week so the admin can chase a renewal. */
export function PlanExpiry({ user }: { user: AdminUser }) {
  if (!user.planEndsAt) return <span>—</span>
  const days = daysLeft(user.planEndsAt)
  const date = new Date(user.planEndsAt).toLocaleDateString('vi-VN')
  return (
    <div>
      <div>{date}</div>
      <Typography.Text type={days <= 7 ? 'danger' : 'secondary'} style={{ fontSize: 12 }}>
        {days === 0 ? 'Hết hạn hôm nay' : `Còn ${days} ngày`}
      </Typography.Text>
    </div>
  )
}

/** Remaining AI credits as a bar; turns red under 20%. */
export function CreditCell({ user }: { user: AdminUser }) {
  if (user.aiCreditLimit == null || user.aiCreditsAvailable == null) return <span>—</span>
  const percent = creditPercentLeft(user.aiCreditLimit, user.aiCreditsAvailable)
  const text = `${user.aiCreditsAvailable.toLocaleString('vi-VN')} / ${user.aiCreditLimit.toLocaleString('vi-VN')}`
  return (
    <Tooltip title={`Còn ${percent}% điểm AI của chu kỳ`}>
      <div style={{ minWidth: 150 }}>
        <Progress percent={percent} showInfo={false} size="small" status={percent < 20 ? 'exception' : 'normal'} />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{text}</Typography.Text>
      </div>
    </Tooltip>
  )
}
