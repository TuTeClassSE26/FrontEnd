import { Alert } from 'antd'

interface ClassCancelledBannerProps {
  /** Lý do quản trị viên ghi khi huỷ lớp. */
  readonly reason?: string | null
  /** 'teacher' nói rõ lớp không thể chỉnh sửa; 'student' nói rõ lớp đã dừng. */
  readonly audience: 'teacher' | 'student'
  readonly className?: string
}

/** Shown on any class page when an administrator has cancelled the class, so the state is visible up front. */
export function ClassCancelledBanner({ reason, audience, className }: ClassCancelledBannerProps) {
  const trimmed = reason?.trim()
  return (
    <Alert
      className={className}
      type="error"
      showIcon
      role="alert"
      style={{ marginBottom: 16 }}
      message="Lớp học này đã bị quản trị viên huỷ"
      description={
        <>
          <div>
            {audience === 'teacher'
              ? 'Bạn vẫn xem được dữ liệu của lớp nhưng không thể chỉnh sửa cho đến khi quản trị viên mở lại.'
              : 'Lớp đã dừng hoạt động. Bạn vẫn xem được dữ liệu cũ của lớp.'}
          </div>
          <div><strong>Lý do:</strong> {trimmed || 'Không có lý do được ghi lại.'}</div>
        </>
      }
    />
  )
}
