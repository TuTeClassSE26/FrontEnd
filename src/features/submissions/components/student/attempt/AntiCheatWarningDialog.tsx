import React from 'react'
import { Button, Modal } from 'antd'
import { WarningOutlined } from '@ant-design/icons'

export interface AntiCheatWarningDialogProps {
  open: boolean
  violationCount: number
  onConfirm: () => void
}

export const AntiCheatWarningDialog: React.FC<AntiCheatWarningDialogProps> = ({
  open,
  violationCount,
  onConfirm,
}) => {
  return (
    <Modal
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
          Hệ thống phát hiện thao tác rời khỏi giao diện bài thi (chuyển tab, thoát toàn màn hình hoặc mất tập trung).
        </p>
        <p style={{ fontSize: '14px', color: '#cf1322', fontWeight: 600 }}>
          Số lần ghi nhận vi phạm: {violationCount}
        </p>
        <p style={{ fontSize: '13px', color: '#595959', marginTop: 8 }}>
          Lưu ý: Nếu tiếp tục vi phạm, bài thi của bạn có thể bị tự động nộp bài và khóa truy cập theo quy định.
        </p>
      </div>
    </Modal>
  )
}
