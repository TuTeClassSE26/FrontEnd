import React from 'react'
import { Button, Modal } from 'antd'
import { WarningOutlined } from '@ant-design/icons'

export interface AntiCheatWarningDialogProps {
  open: boolean
  violationCount: number
  pendingCount?: number
  onConfirm: () => void
}

export const AntiCheatWarningDialog: React.FC<AntiCheatWarningDialogProps> = ({
  open,
  violationCount,
  pendingCount = 0,
  onConfirm,
}) => {
  return (
    <Modal
      centered
      open={open}
      title={
        <span style={{ color: '#d46b08', fontWeight: 600 }}>
          <WarningOutlined style={{ marginRight: 8 }} />
          Cảnh báo vi phạm quy chế thi
        </span>
      }
      closable={false}
      mask={{ closable: false }}
      footer={[
        <Button key="confirm" type="primary" danger onClick={onConfirm}>
          Đã hiểu & Tiếp tục bài thi
        </Button>,
      ]}
    >
      <div style={{ padding: '12px 0' }}>
        <p style={{ fontSize: '15px', lineHeight: '1.6', marginBottom: 12 }}>
          {pendingCount > 0 ? 'Phát hiện hành động vi phạm. Báo cáo đang chờ máy chủ xác nhận lưu.' : 'Báo cáo vi phạm đã được máy chủ ghi nhận.'}
        </p>
        <p style={{ fontSize: '14px', color: '#cf1322', fontWeight: 600 }}>
          Số lần ghi nhận vi phạm: {violationCount}
        </p>
        <p style={{ fontSize: '13px', color: '#595959', marginTop: 8 }}>
          Lịch sử vi phạm sẽ được cung cấp cho giáo viên. Bạn có thể tiếp tục làm bài.
        </p>
      </div>
    </Modal>
  )
}
