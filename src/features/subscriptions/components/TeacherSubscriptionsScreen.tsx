import { HeartFilled, SafetyCertificateFilled, SettingFilled, TeamOutlined } from '@ant-design/icons'
import { Alert, Button, Modal, Spin } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type { ReactNode } from 'react'
import type { SubscriptionPlanView } from '../types/subscription.types'
import { SubscriptionPlanCard } from './SubscriptionPlanCard'
import { LearningMark } from './SubscriptionIllustrations'

const benefits = [
  { icon: <SafetyCertificateFilled />, title: 'Bảo mật dữ liệu', description: 'An toàn, đáng tin cậy' },
  { icon: <TeamOutlined />, title: 'Hỗ trợ nhanh chóng', description: 'Luôn đồng hành cùng bạn' },
  { icon: <SettingFilled />, title: 'Cập nhật liên tục', description: 'Nhiều tính năng mới' },
  { icon: <HeartFilled />, title: 'Vì giáo dục tốt hơn', description: 'Lan tỏa giá trị tri thức' },
]

interface TeacherSubscriptionsScreenProps {
  plans: SubscriptionPlanView[]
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

export function TeacherSubscriptionsScreen({ plans, loading, error, busy, account, onReload, onConfirmRegistration, selectedPlan, onSelectPlan, onCloseRegistration }: TeacherSubscriptionsScreenProps) {
  return (
    <section className="subscriptions" aria-labelledby="subscriptions-title">
      <div className="subscriptions__blob subscriptions__blob--left" aria-hidden="true" />
      <div className="subscriptions__blob subscriptions__blob--right" aria-hidden="true" />
      <div className="subscriptions__content">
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
          {plans.map((plan) => <SubscriptionPlanCard key={plan.code} plan={plan} onSelect={onSelectPlan} disabled={busy || loading} />)}
        </div>
        <footer className="subscriptions__benefits">
          {benefits.map((benefit) => <div className="subscriptions__benefit" key={benefit.title}>
            <span className="subscriptions__benefit-icon" aria-hidden="true">{benefit.icon}</span>
            <div><h3>{benefit.title}</h3><p>{benefit.description}</p></div>
          </div>)}
        </footer>
        {account}
      </div>
      <Modal title={`Đăng ký ${selectedPlan?.name ?? ''}`} open={selectedPlan !== null} onCancel={onCloseRegistration}
        onOk={onConfirmRegistration} confirmLoading={busy} cancelText="Để sau" okText="Thanh toán qua PayOS" closable={!busy} maskClosable={!busy} cancelButtonProps={{ disabled: busy }} centered>
        <p>Đăng ký {selectedPlan?.name}: <strong>{selectedPlan?.price}{selectedPlan?.period}</strong>.</p>
        <p>Gói được kích hoạt sau khi hệ thống xác nhận thanh toán. Nếu bạn đang có gói trả phí, thời hạn mới sẽ được nối tiếp sau thời hạn đã mua.</p>
        {error != null && <Alert type="error" title={getApiErrorMessage(error, 'Không thể tạo thanh toán. Vui lòng thử lại.')} />}
      </Modal>
    </section>
  )
}
