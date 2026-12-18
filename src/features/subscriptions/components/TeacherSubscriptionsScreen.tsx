import { Alert, Button, Modal, Spin } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type { ReactNode } from 'react'
import type { ServicePlanCode, SubscriptionPlanView } from '../types/subscription.types'
import { SubscriptionPlanCard } from './SubscriptionPlanCard'
import { LearningMark } from './SubscriptionIllustrations'
import { useSubscriptionSectionScroll } from '../hooks/useSubscriptionSectionScroll'

interface TeacherSubscriptionsScreenProps {
  plans: SubscriptionPlanView[]
  /** Extra credits sold on top of the current plan; absent when the API has no such product. */
  creditPack?: SubscriptionPlanView
  /** Buying extra credits needs a plan with AI that is running now. */
  canBuyCreditPack: boolean
  /** End of the running AI period, shown so the teacher sees how long extra credits last. */
  currentPeriodEnd?: string | null
  /** The plan the account is on right now; its card is marked instead of offering to buy it again. */
  currentPlan?: ServicePlanCode
  loading: boolean
  error: unknown
  busy: boolean
  account: ReactNode
  onReload: () => void
  onConfirmRegistration: () => void
  selectedPlan: SubscriptionPlanView | null
  onSelectPlan: (plan: SubscriptionPlanView) => void
  onCloseRegistration: () => void
}

export function TeacherSubscriptionsScreen({ plans, creditPack, canBuyCreditPack, currentPeriodEnd, currentPlan, loading, error, busy, account, onReload, onConfirmRegistration, selectedPlan, onSelectPlan, onCloseRegistration }: TeacherSubscriptionsScreenProps) {
  const { ref: scrollRef, section, showSection } = useSubscriptionSectionScroll(selectedPlan !== null)
  return (
    <section ref={scrollRef} className="subscriptions" aria-labelledby="subscriptions-title">
      <div className="subscriptions__blob subscriptions__blob--left" aria-hidden="true" />
      <div className="subscriptions__blob subscriptions__blob--right" aria-hidden="true" />
      <div className="subscriptions__content">
        <section hidden={section !== 'plans'} className="subscriptions__stage subscriptions__stage--plans" id="subscription-plans" aria-label="Các gói dịch vụ">
        <header className="subscriptions__hero">
          <LearningMark />
          <span className="subscriptions__spark subscriptions__spark--left" aria-hidden="true" />
          <h1 id="subscriptions-title">Giảng dạy <span>thông minh</span></h1>
          <p>Đơn giản hơn. Hiệu quả hơn. Dành cho giáo viên hiện đại.</p>
          <span className="subscriptions__underline" aria-hidden="true" />
          <div className="subscriptions__note" aria-hidden="true">Dạy tốt hơn<br />Mỗi ngày
            <svg viewBox="0 0 70 70" fill="none"><path d="M46 5c11 23-1 39-27 49m0 0 6-16m-6 16 18-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <span className="subscriptions__spark subscriptions__spark--right" aria-hidden="true" />
        </header>
        {error != null && <Alert type="error" showIcon title={getApiErrorMessage(error, 'Không thể tải thông tin gói dịch vụ.')} action={<Button onClick={onReload}>Thử lại</Button>} />}
        {loading && <div className="subscriptions__loading"><Spin description="Đang tải gói dịch vụ…" /></div>}
        <div className="subscriptions__plans">
          {plans.map((plan) => <SubscriptionPlanCard key={plan.code} plan={plan} currentPlan={currentPlan} periodEnd={currentPeriodEnd} onSelect={onSelectPlan} disabled={busy || loading} />)}
        </div>
        {creditPack?.isAvailable && (
          <aside className="subscriptions__pack" aria-label="Mua thêm điểm AI">
            <div className="subscriptions__pack-info">
              <h2>Hết điểm AI giữa chu kỳ?</h2>
              <p>{creditPack.features[0]} · {creditPack.price}. {canBuyCreditPack ? creditPack.features[1] : 'Cần đang có gói Tháng hoặc Năm để mua thêm điểm.'}</p>
            </div>
            <Button type="primary" size="large" disabled={busy || loading || !canBuyCreditPack} onClick={() => onSelectPlan(creditPack)}>Mua thêm điểm</Button>
          </aside>
        )}
        </section>
        <section hidden={section !== 'history'} className="subscriptions__stage subscriptions__stage--history" id="subscription-history" aria-label="Lịch sử gói dịch vụ">
          {account}
        </section>
      </div>
      <nav className="subscriptions__section-nav" aria-label="Chuyển mục gói dịch vụ">
        <button type="button" aria-pressed={section === 'plans'} onClick={() => showSection('plans')}>Gói dịch vụ</button>
        <button type="button" aria-pressed={section === 'history'} onClick={() => showSection('history')}>Lịch sử thanh toán</button>
      </nav>
      <Modal title={selectedPlan?.apiCode === 'CreditPack' ? 'Mua thêm điểm AI' : `Đăng ký ${selectedPlan?.name ?? ''}`} open={selectedPlan !== null} onCancel={onCloseRegistration}
        onOk={onConfirmRegistration} confirmLoading={busy} cancelText="Để sau" okText="Thanh toán qua PayOS" closable={!busy} mask={{ closable: !busy }} cancelButtonProps={{ disabled: busy }} centered>
        {selectedPlan?.apiCode === 'CreditPack' ? <>
          <p>{selectedPlan.features[0]}: <strong>{selectedPlan.price}</strong>.</p>
          <p>Điểm được cộng vào gói đang dùng ngay khi hệ thống xác nhận thanh toán và dùng được đến hết thời hạn gói hiện tại{currentPeriodEnd ? ` (${new Date(currentPeriodEnd).toLocaleString('vi-VN')})` : ''}. Điểm không chuyển sang gói kế tiếp và không hoàn lại.</p>
        </> : <>
          <p>Đăng ký {selectedPlan?.name}: <strong>{selectedPlan?.price}{selectedPlan?.period}</strong>.</p>
          <p>Gói được kích hoạt sau khi hệ thống xác nhận thanh toán. Nếu bạn đang có gói trả phí, thời hạn mới sẽ được nối tiếp sau thời hạn đã mua.</p>
        </>}
        {error != null && <Alert type="error" title={getApiErrorMessage(error, 'Không thể tạo thanh toán. Vui lòng thử lại.')} />}
      </Modal>
    </section>
  )
}
