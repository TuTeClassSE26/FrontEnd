import { CheckCircleFilled, CheckOutlined, CrownFilled } from '@ant-design/icons'
import type { ServicePlanCode, SubscriptionPlanView } from '../types/subscription.types'
import { PlanIcon } from './SubscriptionIllustrations'

interface SubscriptionPlanCardProps {
  disabled?: boolean
  plan: SubscriptionPlanView
  /** The plan the account is on right now (Free when nothing is bought). */
  currentPlan?: ServicePlanCode
  /** When the running paid period ends. */
  periodEnd?: string | null
  onSelect: (plan: SubscriptionPlanView) => void
}

const RANK: Record<ServicePlanCode, number> = { Free: 0, Monthly: 1, Yearly: 2, CreditPack: 0 }
/** Only nudge to renew near the end: the last month of a yearly plan, the last week of a monthly one. */
const RENEW_WINDOW_DAYS: Partial<Record<ServicePlanCode, number>> = { Monthly: 7, Yearly: 30 }

export function SubscriptionPlanCard({ plan, onSelect, disabled, currentPlan = 'Free', periodEnd }: SubscriptionPlanCardProps) {
  const current = plan.apiCode === currentPlan
  const paidCurrent = RANK[currentPlan] > 0
  const covered = RANK[plan.apiCode] < RANK[currentPlan]
  const daysLeft = periodEnd ? Math.ceil((new Date(periodEnd).getTime() - Date.now()) / 86_400_000) : null
  const renewable = current && paidCurrent && daysLeft !== null && daysLeft <= (RENEW_WINDOW_DAYS[currentPlan] ?? 0)
  const popular = plan.code === 'monthly' && !paidCurrent
  const blocked = covered || (current && !renewable)
  const label = covered ? 'Gói của bạn đã bao gồm'
    : current && !renewable ? 'Đang sử dụng'
      : !plan.isAvailable ? 'Chưa mở bán'
        : plan.code === 'free' ? 'Bắt đầu ngay' : renewable ? 'Gia hạn ngay' : 'Đăng ký ngay'
  const classes = ['subscription-card', `subscription-card--${plan.code}`]
  if (popular) classes.push('subscription-card--popular')
  if (current) classes.push('subscription-card--current')
  if (covered) classes.push('subscription-card--covered')
  return (
    <article className={classes.join(' ')} aria-labelledby={`plan-${plan.code}`}>
      {current ? <div className="subscription-card__badge subscription-card__badge--current"><CheckCircleFilled /> Đang sử dụng</div>
        : popular && <div className="subscription-card__badge"><CrownFilled /> Phổ biến nhất</div>}
      <div className="subscription-card__heading">
        <span className="subscription-card__icon"><PlanIcon code={plan.code} /></span>
        <div><h2 id={`plan-${plan.code}`}>{plan.name}</h2><p>{plan.subtitle}</p></div>
      </div>
      <div className={`subscription-card__pricing${!plan.isAvailable ? ' subscription-card__pricing--unavailable' : ''}`}>
        <div className="subscription-card__price"><strong>{plan.price}</strong>{plan.period && <span>{plan.period}</span>}</div>
        {plan.code === 'free' && <p>Miễn phí mãi mãi</p>}
        {current && paidCurrent && periodEnd && (renewable
          ? <p className="subscription-card__expiry">Còn {Math.max(daysLeft ?? 0, 0)} ngày, hết hạn {new Date(periodEnd).toLocaleDateString('vi-VN')}</p>
          : <p>Còn hiệu lực đến {new Date(periodEnd).toLocaleDateString('vi-VN')}</p>)}
      </div>
      <ul className="subscription-card__features">
        {plan.features.map((feature) => <li key={feature}><span className="subscription-card__check"><CheckOutlined /></span><span>{feature}</span></li>)}
      </ul>
      <button type="button" className={`subscription-card__button${renewable ? ' subscription-card__button--renew' : ''}`}
        aria-label={`${plan.code === 'free' ? 'Bắt đầu với' : renewable ? 'Gia hạn' : 'Đăng ký'} ${plan.name}`}
        disabled={disabled || blocked || !plan.isAvailable} onClick={() => onSelect(plan)}>
        {label}
      </button>
    </article>
  )
}
