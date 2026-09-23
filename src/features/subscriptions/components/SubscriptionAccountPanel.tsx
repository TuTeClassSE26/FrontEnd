import { Alert, Button, Empty, Popconfirm, Space, Tag } from 'antd'
import type { MySubscription, ServicePlanCode, SubscriptionOrder } from '../types/subscription.types'

const names: Record<ServicePlanCode, string> = { Free: 'Free', Monthly: 'Gói Tháng', Yearly: 'Gói Năm' }
const statuses: Record<SubscriptionOrder['status'], string> = {
  Creating: 'Đang tạo', Pending: 'Chờ thanh toán', Paid: 'Đã thanh toán',
  Cancelled: 'Đã hủy', Expired: 'Hết hạn', NeedsReview: 'Cần đối soát',
}
const date = (value: string) => new Date(value).toLocaleString('vi-VN')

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
  return <section className="subscriptions__account" aria-label="Gói đang dùng và lịch sử thanh toán">
    {returned && <Alert type="info" showIcon title="Kết quả thanh toán được xác nhận từ hệ thống. Nếu đơn vẫn đang chờ, hãy bấm Kiểm tra thanh toán." />}
    {subscription && <div>
      <h2>Gói đang dùng: {names[subscription.planCode]}</h2>
      <p>{subscription.endsAt ? `Có hiệu lực đến ${date(subscription.endsAt)}` : 'Miễn phí, không giới hạn thời hạn'} · AI: {subscription.allowsAi ? 'Được sử dụng' : 'Chưa được sử dụng'}</p>
      {subscription.scheduled.map(period => <p key={period.startsAt}>{names[period.planCode]} đã mua: {date(period.startsAt)} – {date(period.endsAt)}</p>)}
    </div>}
    <h2>Lịch sử thanh toán</h2>
    {orders.length === 0 && <Empty description="Chưa có đơn thanh toán" />}
    {orders.map(order => <article key={order.orderId} className="subscriptions__order">
      <div><strong>{names[order.planCode]} · {order.amountVnd.toLocaleString('vi-VN')}đ</strong><p>Đơn #{order.orderCode} · {date(order.createdAt)}</p><Tag>{statuses[order.status]}</Tag></div>
      {order.status === 'NeedsReview' && <p>Đơn cần được quản trị viên đối soát. Vui lòng liên hệ hỗ trợ trước khi thanh toán thêm.</p>}
      {(order.status === 'Pending' || order.status === 'Creating') && <p>Hạn thanh toán: {date(order.expiresAt)}</p>}
      <Space wrap>
        {order.status === 'Pending' && order.checkoutUrl && new Date(order.expiresAt).getTime() > Date.now() && <Button disabled={busy} onClick={() => onCheckout(order)}>Tiếp tục thanh toán</Button>}
        {order.status !== 'Paid' && <Button disabled={busy} onClick={() => onRefresh(order.orderId)}>Kiểm tra thanh toán</Button>}
        {(order.status === 'Pending' || order.status === 'Creating') && <Popconfirm title="Hủy đơn thanh toán này?" onConfirm={() => onCancel(order.orderId)} okText="Hủy đơn" cancelText="Giữ lại"><Button danger disabled={busy}>Hủy đơn</Button></Popconfirm>}
      </Space>
    </article>)}
    <Space><Button disabled={busy || page === 1} onClick={() => onPage(page - 1)}>Trang trước</Button><span>Trang {page}</span><Button disabled={busy || orders.length < 20} onClick={() => onPage(page + 1)}>Trang sau</Button></Space>
  </section>
}
