import React from 'react'
import { Alert, Button } from 'antd'
import { FullscreenOutlined, LockOutlined, SyncOutlined } from '@ant-design/icons'

export interface AttemptProtectionNoticeProps {
  isFullscreen: boolean
  fullscreenSupported: boolean
  pendingCount: number
  onEnterFullscreen: () => void
  onRetryPending: () => void
}

export const AttemptProtectionNotice: React.FC<AttemptProtectionNoticeProps> = ({
  isFullscreen,
  fullscreenSupported,
  pendingCount,
  onEnterFullscreen,
  onRetryPending,
}) => {
  if (!fullscreenSupported) {
    return (
      <Alert
        type="warning"
        showIcon
        icon={<LockOutlined />}
        title="Trình duyệt không hỗ trợ đầy đủ chế độ toàn màn hình"
        description="Vui lòng sử dụng Chrome, Firefox hoặc Edge mới nhất để đảm bảo tính năng giám sát bài thi."
        style={{ marginBottom: 16 }}
      />
    )
  }

  if (!isFullscreen) {
    return (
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
    )
  }

  if (pendingCount > 0) {
    return (
      <Alert
        type="info"
        showIcon
        icon={<SyncOutlined spin />}
        title={`Đang đồng bộ ${pendingCount} báo cáo vi phạm...`}
        action={
          <Button size="small" onClick={onRetryPending}>
            Thử lại ngay
          </Button>
        }
        style={{ marginBottom: 16 }}
      />
    )
  }

  return null
}
