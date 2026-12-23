import { useEffect, useState } from 'react'
import { Alert, Button, Modal, Spin, message } from 'antd'
import { CopyOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useTuitionCheckout } from '../hooks/useTuitionCheckout'
import { useTuitionAction } from '../hooks/useTuition'
import { money, periodLabel } from '../utils/tuitionPresentation'
import { TuitionStatus } from './TuitionDisplay'
import { TuitionPaymentConfirm } from './TuitionPaymentConfirm'
import type { TuitionCheckout, TuitionInvoice } from '../types/tuition.types'
import '../tuition.css'

interface StudentTuitionPaymentModalProps {
  open: boolean
  title?: string
  /** Invoices to show, taken from a live query so a status change closes the QR. */
  invoices: TuitionInvoice[]
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  onClose: () => void
}

/** A student's invoice details with the VietQR checkout and the "I have transferred" report. */
export function StudentTuitionPaymentModal({
  open,
  title = 'Thông tin học phí',
  invoices,
  isLoading = false,
  isError = false,
  onRetry,
  onClose,
}: StudentTuitionPaymentModalProps) {
  const action = useTuitionAction()
  const [checkout, setCheckout] = useState<TuitionCheckout | null>(null)
  const [qrFailed, setQrFailed] = useState(false)

  const checkoutMutation = useTuitionCheckout({
    onSuccess: result => {
      setQrFailed(false)
      setCheckout(result)
    },
    onError: error => {
      message.error(getApiErrorMessage(error, 'Không thể tải mã QR.'))
      onRetry?.()
    },
  })

  const active = invoices.find(i => i.invoiceId === checkout?.invoiceId)

  useEffect(() => {
    if (!open) setCheckout(null)
  }, [open])

  useEffect(() => {
    if (checkout && (!active || active.status !== 'Unpaid')) setCheckout(null)
  }, [active, checkout])

  async function report() {
    if (!checkout || active?.status !== 'Unpaid') return
    try {
      await action.mutateAsync({ invoiceId: checkout.invoiceId, action: 'report-transfer', checkout })
      setCheckout(null)
      message.success('Đã báo chuyển khoản. Vui lòng chờ giáo viên xác nhận.')
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không thể báo chuyển khoản.'))
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      message.success('Đã sao chép.')
    } catch {
      message.error('Không thể sao chép.')
    }
  }

  return (
    <Modal
      open={open}
      title={title}
      footer={<Button onClick={onClose}>Đóng</Button>}
      onCancel={onClose}
      width={680}
      centered
      className="tuition-modal"
      styles={{ body: { maxHeight: 'calc(100dvh - 180px)', overflowY: 'auto' } }}
    >
      {isLoading ? (
        <Spin description="Đang tải học phí..." />
      ) : isError ? (
        <Alert
          type="error"
          title="Không thể tải học phí"
          action={onRetry && <Button onClick={onRetry}>Thử lại</Button>}
        />
      ) : invoices.length === 0 ? (
        <p>Chưa phát sinh học phí phải nộp.</p>
      ) : (
        <div className="student-tuition-modal-content">
          {invoices.map(i => {
            const isCurrentCheckout = checkout?.invoiceId === i.invoiceId
            const latestPayment = i.payments[0]

            return (
              <div className="student-tuition-invoice-card" key={i.invoiceId}>
                <div className="invoice-header">
                  <div>
                    <h3>{periodLabel(i)}</h3>
                    <b className="invoice-amount">{money(i.amount)}</b>
                    <p className="invoice-due">{i.status === 'Draft' || i.status === 'Review'
                      ? `${i.units}${i.cycleSessions ? `/${i.cycleSessions}` : ''} buổi · ${money(i.unitAmount)}/buổi`
                      : `Hạn nộp: ${dayjs(i.dueDate).format('DD/MM/YYYY')}`}</p>
                  </div>
                  <TuitionStatus invoice={i} />
                </div>

                {(i.status === 'Draft' || i.status === 'Review') && <Alert type="info" showIcon
                  style={{ marginTop: 12 }} title="Học phí tạm tính — chưa yêu cầu thanh toán"
                  description={i.reviewDeadline ? `Giáo viên kiểm tra đến ${dayjs(i.reviewDeadline).format('DD/MM/YYYY HH:mm')}.` : 'Khoản thu sẽ được phát hành khi kết thúc chu kỳ.'} />}
                {!!i.sessions?.length && <details style={{ marginTop: 12 }}><summary>Các buổi tính học phí ({i.sessions.length})</summary>
                  {i.sessions.map(s => <p key={s.sessionId}>{dayjs(s.startDateTime).format('DD/MM/YYYY')} · {money(s.unitAmount)}</p>)}
                </details>}

                {/* Unpaid: QR on the left, transfer details on the right. */}
                {i.status === 'Unpaid' && (
                  <div className="unpaid-qr-section">
                    {checkoutMutation.isPending && checkoutMutation.variables === i.invoiceId ? (
                      <div className="qr-loading-box">
                        <Spin description="Đang tải mã VietQR..." />
                      </div>
                    ) : isCurrentCheckout && checkout ? (
                      <div className="student-tuition-checkout-grid">
                        <div className="checkout-qr-col">
                          {qrFailed ? (
                            <Alert
                              type="warning"
                              title="Không tải được ảnh QR."
                            />
                          ) : (
                            <div className="qr-image-wrapper">
                              <img
                                src={checkout.qrUrl}
                                alt="Mã VietQR chuyển khoản học phí"
                                referrerPolicy="no-referrer"
                                onError={() => setQrFailed(true)}
                              />
                              <span className="qr-hint">Quét mã bằng ứng dụng Ngân hàng</span>
                            </div>
                          )}
                        </div>

                        <div className="checkout-info-col">
                          <dl className="checkout-details-list">
                            <div><dt>Ngân hàng</dt><dd>{checkout.bankName}</dd></div>
                            <div><dt>Người nhận</dt><dd>{checkout.accountHolder}</dd></div>
                            <div>
                              <dt>Số tài khoản</dt>
                              <dd>
                                <span>{checkout.accountNumber}</span>
                                <Button
                                  size="small"
                                  icon={<CopyOutlined />}
                                  onClick={() => void copy(checkout.accountNumber)}
                                />
                              </dd>
                            </div>
                            <div><dt>Số tiền</dt><dd className="highlight-amount">{money(checkout.amount)}</dd></div>
                            <div>
                              <dt>Nội dung</dt>
                              <dd>
                                <span className="content-text">{checkout.transferContent}</span>
                                <Button
                                  size="small"
                                  icon={<CopyOutlined />}
                                  onClick={() => void copy(checkout.transferContent)}
                                />
                              </dd>
                            </div>
                          </dl>
                          <div className="checkout-actions">
                            <TuitionPaymentConfirm
                              title="Xác nhận đã chuyển khoản?"
                              description="Yêu cầu sẽ được gửi tới giáo viên để xác nhận."
                              okText="Tôi đã chuyển"
                              cancelText="Hủy"
                              onConfirm={report}
                            >
                              <Button type="primary" loading={action.isPending} block size="large">
                                Tôi đã chuyển khoản
                              </Button>
                            </TuitionPaymentConfirm>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="primary"
                        loading={checkoutMutation.isPending && checkoutMutation.variables === i.invoiceId}
                        onClick={() => checkoutMutation.mutate(i.invoiceId)}
                      >
                        Mở VietQR
                      </Button>
                    )}
                    {i.payments[0]?.status === 'Rejected' && (
                      <Alert
                        type="warning"
                        showIcon
                        style={{ marginTop: 12 }}
                        title="Giao dịch trước chưa được giáo viên ghi nhận. Vui lòng kiểm tra và chuyển khoản lại."
                      />
                    )}
                  </div>
                )}

                {/* Pending: the transfer was reported and waits for the teacher. */}
                {i.status === 'Pending' && (
                  <div className="pending-info-box">
                    <Alert
                      type="info"
                      showIcon
                      title="Đang chờ giáo viên xác nhận"
                      description="Bạn đã gửi báo chuyển khoản. Giáo viên đang kiểm tra giao dịch và sẽ xác nhận khoản thu sớm nhất."
                    />
                    {latestPayment && (
                      <div className="payment-report-info">
                        <h4>Thông tin đã báo:</h4>
                        <p><strong>Hình thức:</strong> {latestPayment.paymentMethod === 'Cash' ? 'Tiền mặt' : 'Chuyển khoản VietQR'}</p>
                        <p><strong>Thời gian báo:</strong> {dayjs(latestPayment.reportedAt).format('DD/MM/YYYY HH:mm')}</p>
                        {latestPayment.bankAccountNumber && (
                          <p><strong>Số tài khoản:</strong> {latestPayment.bankAccountNumber} ({latestPayment.bankAccountHolderName})</p>
                        )}
                        {latestPayment.transferContent && (
                          <p><strong>Nội dung:</strong> {latestPayment.transferContent}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Paid: confirmed by the teacher. */}
                {i.status === 'Paid' && (
                  <div className="paid-info-box">
                    <Alert
                      type="success"
                      showIcon
                      title="Đã hoàn thành thanh toán"
                      description={
                        latestPayment?.paymentMethod === 'Cash'
                          ? 'Giáo viên đã xác nhận thu tiền mặt cho khoản học phí này.'
                          : 'Giáo viên đã xác nhận khoản chuyển khoản của bạn thành công.'
                      }
                    />
                    {latestPayment?.reviewedAt && (
                      <p className="paid-time-text">
                        Thời gian xác nhận: {dayjs(latestPayment.reviewedAt).format('DD/MM/YYYY HH:mm')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
