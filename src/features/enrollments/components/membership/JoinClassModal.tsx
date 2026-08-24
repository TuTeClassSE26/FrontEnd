import { Alert, Input, Modal } from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  KeyOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserAddOutlined,
} from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { useJoinClass, usePreviewJoinClass } from '../../hooks/useStudentMembership'
import '@/shared/components/ConfirmDialog/confirm-dialog.css'
import './membership.css'

interface Props {
  open: boolean
  onClose: () => void
  onJoined: (classId: string) => void
}

function LeafDecoration({ className }: { className: string }) {
  return (
    <svg
      className={`confirm-dialog-card__bg-decor ${className}`}
      viewBox="0 0 140 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10 110C35 90 45 60 40 10C65 35 60 70 50 100"
        stroke="#ffd8be"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M25 80C10 70 5 50 15 35C30 50 35 70 25 80Z"
        fill="#fff7f2"
        stroke="#ffe3d1"
        strokeWidth="1"
      />
      <path
        d="M45 65C35 50 38 30 52 20C60 38 58 55 45 65Z"
        fill="#fff7f2"
        stroke="#ffe3d1"
        strokeWidth="1"
      />
      <path
        d="M35 105C55 100 80 95 110 90"
        stroke="#ffe3d1"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M60 98C70 85 80 80 95 90C85 100 70 105 60 98Z"
        fill="#fffaf7"
        stroke="#ffeadc"
        strokeWidth="1"
      />
    </svg>
  )
}

export function JoinClassModal({ open, onClose, onJoined }: Props) {
  const [invitation, setInvitation] = useState('')
  const preview = usePreviewJoinClass()
  const join = useJoinClass()

  useEffect(() => {
    if (open) return
    setInvitation('')
    preview.reset()
    join.reset()
  }, [open])

  const close = () => {
    if (!preview.isPending && !join.isPending) onClose()
  }

  const handleResetSearch = () => {
    setInvitation('')
    preview.reset()
    join.reset()
  }

  const handleJoin = async () => {
    const result = await join.mutateAsync(invitation)
    if (result.enrollmentStatus === 'Active') onJoined(result.classId)
  }

  const isSubmitDisabled = !preview.data ? !invitation.trim() : (preview.data.status !== 'Available' || join.isPending)
  const isPending = preview.isPending || join.isPending

  return (
    <Modal
      open={open}
      onCancel={close}
      title={null}
      footer={null}
      closable={false}
      destroyOnHidden
      centered
      width={480}
      className="confirm-dialog-modal"
    >
      <div className="confirm-dialog-card">
        <LeafDecoration className="confirm-dialog-card__bg-decor--left" />
        <LeafDecoration className="confirm-dialog-card__bg-decor--right" />

        <div className="confirm-dialog-card__inner">
          <div className="confirm-dialog-badge confirm-dialog-badge--primary">
            <div className="confirm-dialog-badge__inner-circle">
              <span className="confirm-dialog-badge__icon">
                <UserAddOutlined />
              </span>
            </div>
          </div>

          <h3 className="confirm-dialog-title">Tham gia lớp học</h3>
          <div className="confirm-dialog-divider confirm-dialog-divider--primary" />

          <p className="confirm-dialog-content">Nhập mã mời hoặc đường dẫn mời do giáo viên cung cấp.</p>

          <div className="student-membership-form" style={{ marginTop: 8, marginBottom: 24 }}>
            <Input
              value={invitation}
              onChange={(event) => setInvitation(event.target.value)}
              placeholder="Mã hoặc đường dẫn mời"
              disabled={isPending}
              size="large"
              prefix={<KeyOutlined style={{ color: '#94a3b8', marginRight: 4 }} />}
              className="student-membership-input"
            />

            {preview.error && (
              <Alert
                type="error"
                showIcon
                message="Không thể kiểm tra lời mời"
                description={(preview.error as Error).message}
                style={{ borderRadius: 12 }}
              />
            )}

            {join.error && (
              <Alert
                type="error"
                showIcon
                message="Không thể tham gia lớp"
                description={(join.error as Error).message}
                style={{ borderRadius: 12 }}
              />
            )}

            {preview.data && (
              <section className="student-join-preview">
                {preview.data.imageUrl && <img src={preview.data.imageUrl} alt="" />}
                <div>
                  <strong>{preview.data.className}</strong>
                  <span>{preview.data.subjectName} · {preview.data.teacherDisplayName}</span>
                </div>
                {preview.data.status !== 'Available' && (
                  <Alert
                    type="info"
                    showIcon
                    message={preview.data.status === 'Pending' ? 'Yêu cầu của bạn đang chờ duyệt.' : 'Bạn đã tham gia lớp này.'}
                  />
                )}
              </section>
            )}

            {join.data?.enrollmentStatus === 'Pending' && (
              <Alert
                type="success"
                showIcon
                message="Đã gửi yêu cầu tham gia. Vui lòng chờ giáo viên duyệt."
                style={{ borderRadius: 12 }}
              />
            )}
          </div>

          <div className="confirm-dialog-actions">
            <button
              type="button"
              className="confirm-dialog-btn confirm-dialog-btn--cancel"
              onClick={close}
              disabled={isPending}
            >
              <CloseOutlined />
              <span>Đóng</span>
            </button>

            {!preview.data ? (
              <button
                type="button"
                className="confirm-dialog-btn confirm-dialog-btn--primary"
                disabled={isSubmitDisabled || isPending}
                onClick={() => preview.mutate(invitation)}
              >
                <SearchOutlined />
                <span>{preview.isPending ? 'Đang kiểm tra...' : 'Kiểm tra lớp'}</span>
              </button>
            ) : preview.data.status === 'Available' && !join.data ? (
              <button
                type="button"
                className="confirm-dialog-btn confirm-dialog-btn--primary"
                disabled={join.isPending}
                onClick={() => void handleJoin()}
              >
                <CheckOutlined />
                <span>
                  {join.isPending
                    ? 'Đang gửi...'
                    : preview.data.requireStudentApproval
                    ? 'Gửi yêu cầu'
                    : 'Tham gia'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="confirm-dialog-btn confirm-dialog-btn--cancel"
                style={{ border: '1px solid #2f7cff', color: '#2f7cff' }}
                onClick={handleResetSearch}
              >
                <ReloadOutlined />
                <span>Nhập mã khác</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
