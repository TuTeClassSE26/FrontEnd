import React from 'react'
import { Alert, Button } from 'antd'
import { FullscreenOutlined, LockOutlined } from '@ant-design/icons'

export interface AttemptProtectionNoticeProps {
  isFullscreen: boolean
  fullscreenSupported: boolean
  pendingCount: number
  sendingCount?: number
  reportError?: string | null
  onEnterFullscreen: () => void
  onRetryPending: () => void
}

export const AttemptProtectionNotice: React.FC<AttemptProtectionNoticeProps> = ({
  isFullscreen,
  fullscreenSupported,
  pendingCount,
  sendingCount = 0,
  reportError,
  onEnterFullscreen,
  onRetryPending,
}) => {
  return <>
    {pendingCount > 0 && <Alert type="warning" showIcon
      title={sendingCount > 0 ? `Đang gửi ${sendingCount} sự kiện vi phạm` : `Có ${pendingCount} sự kiện chờ đồng bộ`}
      description="Số vi phạm hiển thị sẽ cập nhật khi máy chủ nhận được sự kiện."
      action={<Button disabled={sendingCount > 0} onClick={onRetryPending}>Thử đồng bộ ngay</Button>}
      style={{ marginBottom: 16 }} />}
    {reportError && <Alert type="warning" showIcon title={reportError} style={{ marginBottom: 16 }} />}
    {!fullscreenSupported ? (
      <Alert
        type="warning"
        showIcon
        icon={<LockOutlined />}
        title="Trình duyệt không hỗ trợ đầy đủ chế độ toàn màn hình"
        description="Vui lòng sử dụng Chrome, Firefox hoặc Edge mới nhất để đảm bảo tính năng giám sát bài thi."
        style={{ marginBottom: 16 }}
      />
    ) : !isFullscreen ? (
      <Alert
        type="error"
        showIcon
        icon={<LockOutlined />}
        title="Bài thi yêu cầu chế độ toàn màn hình (Fullscreen)"
        description="Mọi thao tác thoát toàn màn hình sẽ bị tính là một vi phạm quy chế thi."
        action={
          <Button type="primary" danger icon={<FullscreenOutlined />} onClick={onEnterFullscreen}>
            Vào lại toàn màn hình
          </Button>
        }
        style={{ marginBottom: 16 }}
      />
    ) : null}
  </>
}
