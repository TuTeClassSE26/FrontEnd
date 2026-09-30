import { ThunderboltOutlined } from '@ant-design/icons'
import { Button, Space } from 'antd'

interface BatchAiGradingModalProps {
  open: boolean
  submissionCount: number
  essayQuestionCount: number | null
  loading?: boolean
  onCancel: () => void
  onStart: () => void
}

export function BatchAiGradingModal({
  open,
  submissionCount,
  essayQuestionCount,
  loading = false,
  onCancel,
  onStart,
}: BatchAiGradingModalProps) {
  if (!open) return null

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 1050, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)' }}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onCancel()
      }}
    >
      <div
        style={{ background: '#fff', borderRadius: 12, padding: '28px 28px 20px', width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <Space style={{ color: '#6d28d9', fontSize: 16, width: '100%', justifyContent: 'center', marginBottom: 16 }}>
          <strong>Chấm tự động cả lớp</strong>
        </Space>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#faf5ff', padding: '16px 12px', borderRadius: 10, border: '1px solid #e9d5ff', marginBottom: 20 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Số bài nộp</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#6d28d9' }}>{submissionCount} học sinh</div>
          </div>
          <div style={{ textAlign: 'center', borderLeft: '1px solid #e9d5ff' }}>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Câu tự luận</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0284c7' }}>
              {essayQuestionCount == null ? 'Đang tải...' : `${essayQuestionCount} câu/bài`}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onCancel()
            }}
            style={{ padding: '6px 18px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer' }}
          >
            Hủy
          </button>
          <Button
            type="primary"
            icon={<ThunderboltOutlined />}
            loading={loading}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onStart()
            }}
            style={{ background: '#6d28d9', borderColor: '#6d28d9', padding: '0 24px' }}
          >
            Bắt đầu
          </Button>
        </div>
      </div>
    </div>
  )
}
