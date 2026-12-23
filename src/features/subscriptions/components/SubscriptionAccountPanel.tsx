import { useId, useState } from 'react'
import { ArrowRightOutlined, CalendarOutlined, CheckCircleFilled, ClockCircleOutlined, CloseCircleFilled, CloseCircleOutlined, CreditCardOutlined, NumberOutlined, RightOutlined, SettingOutlined, SyncOutlined } from '@ant-design/icons'
import { Alert, Button, Empty, Modal, Popconfirm, Space } from 'antd'
import type { MySubscription, ServicePlanCode, SubscriptionOrder } from '../types/subscription.types'
import { AiCreditMeter } from './AiCreditMeter'

const names: Record<ServicePlanCode, string> = { Free: 'Free', Monthly: 'Gói Tháng', Yearly: 'Gói Năm', CreditPack: 'Điểm AI mua thêm' }
const statuses: Record<SubscriptionOrder['status'], string> = {
  Creating: 'Đang tạo', Pending: 'Chờ thanh toán', Paid: 'Đã thanh toán',
  Cancelled: 'Đã hủy', Expired: 'Hết hạn', NeedsReview: 'Cần đối soát', Rejected: 'Bị từ chối',
}
const date = (value: string) => new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
const day = (value: string) => new Date(value).toLocaleDateString('vi-VN')
const money = (value: number) => value.toLocaleString('vi-VN') + 'đ'
function CrownIcon() {
  const id = useId()
  return <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="8" y1="12" x2="55" y2="49" gradientUnits="userSpaceOnUse"><stop stopColor="#ffbb60" /><stop offset=".6" stopColor="#ff9415" /><stop offset="1" stopColor="#ea580c" /></linearGradient></defs>
    <path d="M10 42 4 17c-.6-2.7 1.8-4.4 4-2.8l15 10L29 6c1-3 5-3 6 0l7 18 14-10c2.2-1.6 4.7.1 4 2.8L54 42a5 5 0 0 1-5 4H15a5 5 0 0 1-5-4Z" fill={`url(#${id})`} />
    <rect x="12" y="51" width="40" height="7" rx="3.5" fill={`url(#${id})`} />
  </svg>
}
function SparkleIcon() {
  return <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="m10 3 2.8 6.2L19 12l-6.2 2.8L10 21l-2.8-6.2L1 12l6.2-2.8L10 3Zm10-2 1.2 2.8L24 5l-2.8 1.2L20 9l-1.2-2.8L16 5l2.8-1.2L20 1Zm0 15 .9 2.1L23 19l-2.1.9L20 22l-.9-2.1L17 19l2.1-.9L20 16Z" /></svg>
}
function orderTone(order: SubscriptionOrder) {
  return order.status === 'Paid' ? 'success' : order.status === 'Cancelled' || order.status === 'Expired' || order.status === 'Rejected' ? 'danger' : 'warning'
}
function orderNote(order: SubscriptionOrder) {
  switch (order.status) {
    case 'Paid': return order.subscriptionEndsAt ? 'Hiệu lực đến ' + date(order.subscriptionEndsAt) : order.paidAt ? 'Thanh toán lúc ' + date(order.paidAt) : 'Giao dịch đã hoàn tất'
    case 'Cancelled': return 'Giao dịch đã bị hủy'
    case 'Expired': return 'Đã hết thời hạn thanh toán'
    case 'NeedsReview': return 'Đơn cần được quản trị viên đối soát. Vui lòng liên hệ hỗ trợ trước khi thanh toán thêm.'
    case 'Rejected': return 'Quản trị viên đã từ chối đơn sau khi đối soát. Vui lòng liên hệ hỗ trợ về khoản đã thanh toán.'
    default: return 'Hạn thanh toán: ' + date(order.expiresAt)
  }
}
interface SubscriptionAccountPanelProps {
  subscription?: MySubscription
  orders: SubscriptionOrder[]
  page: number
  busy: boolean
  returned: boolean
  onPage: (page: number) => void
  onRefresh: (id: string) => void
  onCancel: (id: string) => void
  onCheckout: (order: SubscriptionOrder) => void
}
export function SubscriptionAccountPanel({ subscription, orders, page, busy, returned, onPage, onRefresh, onCancel, onCheckout }: SubscriptionAccountPanelProps) {
  const [selectedOrder, setSelectedOrder] = useState<SubscriptionOrder | null>(null)
  return <section className="subscriptions__account" aria-label="Gói đang dùng và lịch sử thanh toán">
    {returned && <Alert type="info" showIcon title="Kết quả thanh toán được xác nhận từ hệ thống. Nếu đơn vẫn đang chờ, hãy bấm Kiểm tra thanh toán." />}
    <div className="subscriptions__account-grid">
      {subscription && <aside className="subscriptions__current" aria-label="Gói đang dùng">
        <div className="subscriptions__current-head">
          <span className="subscriptions__current-icon" aria-hidden="true"><CrownIcon /></span>
          <div><small>Gói đang dùng</small><h2>{names[subscription.planCode]}</h2></div>
        </div>
        <p className="subscriptions__current-line">{subscription.endsAt ? 'Có hiệu lực đến ' + day(subscription.endsAt) : 'Miễn phí, không giới hạn thời hạn'}</p>
        <div className="subscriptions__current-badges"><span><SparkleIcon />{subscription.allowsAi ? 'Được AI hỗ trợ' : 'Chưa bao gồm AI'}</span><span className="subscriptions__current-badge--live">Đang hoạt động</span></div>
        {subscription.allowsAi && <AiCreditMeter />}
        {subscription.scheduled.map(period => <p className="subscriptions__current-line" key={period.startsAt}>{names[period.planCode]} đã mua: {day(period.startsAt)} – {day(period.endsAt)}</p>)}
        <Button className="subscriptions__manage" icon={<SettingOutlined />} href="#subscription-plans">Xem các gói</Button>
      </aside>}
      <section className="subscriptions__ledger" aria-label="Lịch sử thanh toán">
        <header className="subscriptions__history-heading"><div><h2>Lịch sử thanh toán</h2><p>Các giao dịch và trạng thái gói của bạn.</p></div>{orders.length > 0 && <span className="subscriptions__history-count">{orders.length} giao dịch</span>}</header>
        {orders.length === 0 ? <Empty description="Chưa có đơn thanh toán" /> : <div className="subscriptions__history" role="region" aria-label="Danh sách giao dịch" tabIndex={0}>
          {orders.map(order => {
            const tone = orderTone(order)
            return <article key={order.orderId} className={'subscriptions__order subscriptions__order--' + tone}>
              <span className="subscriptions__order-icon" aria-hidden="true">{tone === 'success' ? <CreditCardOutlined /> : tone === 'danger' ? <CloseCircleOutlined /> : <ClockCircleOutlined />}</span>
              <div className="subscriptions__order-info"><h3>{names[order.planCode]} · {money(order.amountVnd)}</h3><div className="subscriptions__order-meta"><span>Đơn #{order.orderCode}</span><span><CalendarOutlined aria-hidden="true" />{date(order.createdAt)}</span></div></div>
              <div className="subscriptions__order-status"><span className="subscriptions__status">{tone === 'success' ? <CheckCircleFilled /> : tone === 'danger' ? <CloseCircleFilled /> : <ClockCircleOutlined />}{statuses[order.status]}</span><p>{orderNote(order)}</p></div>
              <div className="subscriptions__order-actions">
                {order.status === 'Paid' && <Button size="small" onClick={() => setSelectedOrder(order)}>Xem chi tiết<RightOutlined /></Button>}
                {order.status === 'Pending' && order.checkoutUrl && new Date(order.expiresAt).getTime() > Date.now() && <Button size="small" type="primary" disabled={busy} onClick={() => onCheckout(order)}>Tiếp tục thanh toán</Button>}
                {/* Only an open order can still change; a cancelled, expired or rejected one is final (late money arrives by webhook). */}
                {(order.status === 'Pending' || order.status === 'Creating' || order.status === 'NeedsReview') && <Button size="small" icon={<SyncOutlined />} disabled={busy} onClick={() => onRefresh(order.orderId)}>Kiểm tra</Button>}
                {(order.status === 'Pending' || order.status === 'Creating') && <Popconfirm title="Hủy đơn thanh toán này?" onConfirm={() => onCancel(order.orderId)} okText="Hủy đơn" cancelText="Giữ lại"><Button size="small" danger disabled={busy}>Hủy đơn</Button></Popconfirm>}
              </div>
            </article>
          })}
        </div>}
    {(page > 1 || orders.length >= 20) && <Space className="subscriptions__pagination"><Button disabled={busy || page === 1} onClick={() => onPage(page - 1)}>Trang trước</Button><span>Trang {page}</span><Button disabled={busy || orders.length < 20} onClick={() => onPage(page + 1)}>Trang sau</Button></Space>}
      </section>
    </div>
    <Modal className="subscriptions__order-modal" title="Chi tiết giao dịch" open={selectedOrder !== null} onCancel={() => setSelectedOrder(null)} centered width={560} footer={<Button onClick={() => setSelectedOrder(null)}>Đóng</Button>}>
      {selectedOrder && <div className={'subscriptions__receipt subscriptions__receipt--' + orderTone(selectedOrder)}>
        <div className="subscriptions__receipt-hero">
          <span className="subscriptions__receipt-icon" aria-hidden="true"><CrownIcon /></span>
          <div className="subscriptions__receipt-head">
            <small>{names[selectedOrder.planCode]}</small>
            <strong>{money(selectedOrder.amountVnd)}</strong>
          </div>
          <span className="subscriptions__receipt-status">{orderTone(selectedOrder) === 'success' ? <CheckCircleFilled /> : orderTone(selectedOrder) === 'danger' ? <CloseCircleFilled /> : <ClockCircleOutlined />}{statuses[selectedOrder.status]}</span>
        </div>
        <dl className="subscriptions__receipt-rows">
          <div><dt><NumberOutlined />Mã đơn</dt><dd>#{selectedOrder.orderCode}</dd></div>
          <div><dt><CalendarOutlined />Ngày tạo</dt><dd>{date(selectedOrder.createdAt)}</dd></div>
          {selectedOrder.paidAt && <div><dt><CreditCardOutlined />Ngày thanh toán</dt><dd>{date(selectedOrder.paidAt)}</dd></div>}
        </dl>
        {(selectedOrder.subscriptionStartsAt || selectedOrder.subscriptionEndsAt) && <div className="subscriptions__receipt-period">
          <div><small>Hiệu lực từ</small><strong>{selectedOrder.subscriptionStartsAt ? date(selectedOrder.subscriptionStartsAt) : '—'}</strong></div>
          <ArrowRightOutlined aria-hidden="true" />
          <div><small>Hiệu lực đến</small><strong>{selectedOrder.subscriptionEndsAt ? date(selectedOrder.subscriptionEndsAt) : '—'}</strong></div>
        </div>}
      </div>}
    </Modal>
  </section>
}
