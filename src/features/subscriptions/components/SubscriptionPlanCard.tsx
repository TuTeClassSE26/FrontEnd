import { CheckOutlined, CrownFilled } from '@ant-design/icons'
import type { SubscriptionPlanView } from '../types/subscription.types'
import { PlanIcon } from './SubscriptionIllustrations'

interface SubscriptionPlanCardProps {
  disabled?: boolean
  plan: SubscriptionPlanView
  onSelect: (plan: SubscriptionPlanView) => void
}

export function SubscriptionPlanCard({ plan, onSelect, disabled }: SubscriptionPlanCardProps) {
  return (
    <article className={`subscription-card subscription-card--${plan.code}`} aria-labelledby={`plan-${plan.code}`}>
      {plan.code === 'monthly' && <div className="subscription-card__badge"><CrownFilled /> Phổ biến nhất</div>}
      <div className="subscription-card__heading">
        <span className="subscription-card__icon"><PlanIcon code={plan.code} /></span>
        <div><h2 id={`plan-${plan.code}`}>{plan.name}</h2><p>{plan.subtitle}</p></div>
      </div>
      <div className={`subscription-card__pricing${!plan.isAvailable ? ' subscription-card__pricing--unavailable' : ''}`}>
        <div className="subscription-card__price"><strong>{plan.price}</strong>{plan.period && <span>{plan.period}</span>}</div>
        {plan.code === 'free' && <p>Miễn phí mãi mãi</p>}
      </div>
      <ul className="subscription-card__features">
        {plan.features.map((feature) => <li key={feature}><span className="subscription-card__check"><CheckOutlined /></span><span>{feature}</span></li>)}
      </ul>
      <button type="button" className="subscription-card__button" aria-label={`${plan.code === 'free' ? 'Bắt đầu với' : 'Đăng ký'} ${plan.name}`}
        disabled={disabled || !plan.isAvailable} onClick={() => onSelect(plan)}>
        {!plan.isAvailable ? 'Chưa mở bán' : plan.code === 'free' ? 'Bắt đầu ngay' : 'Đăng ký ngay'}
      </button>
    </article>
  )
}
