import { ThunderboltOutlined } from '@ant-design/icons'
import { Button, Space } from 'antd'

interface BatchAiGradingModalProps {
  open: boolean
  submissionCount: number
  essayQuestionCount: number | null
  missingRubricCount?: number
  missingRubricLabels?: string[]
  loading?: boolean
  onCancel: () => void
  onStart: () => void
}

export function BatchAiGradingModal({
  open,
  submissionCount,
  essayQuestionCount,
  missingRubricCount = 0,
  missingRubricLabels = [],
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
        <Space style={{ color: '#4f46e5', fontSize: 16, width: '100%', justifyContent: 'center', marginBottom: 16 }}>
          <strong>Chấm tự động cả lớp</strong>
        </Space>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#eef2ff', padding: '16px 12px', borderRadius: 10, border: '1px solid #c7d2fe', marginBottom: 20 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>Số bài nộp</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#4f46e5' }}>{submissionCount} học sinh</div>
          </div>
          <div style={{ textAlign: 'center', borderLeft: '1px solid #c7d2fe' }}>
            <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>Câu tự luận</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#4f46e5' }}>
              {essayQuestionCount == null ? 'Đang tải...' : `${essayQuestionCount} câu/bài`}
            </div>
          </div>
        </div>
        {missingRubricCount > 0 ? (
          <div
            role="alert"
            style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: 8, padding: '10px 12px', fontSize: 13, marginBottom: 16, lineHeight: 1.5 }}
          >
            <strong>{missingRubricCount} câu chưa có barem</strong>
            {missingRubricLabels.length > 0 ? ` (${missingRubricLabels.join(', ')})` : ''} nên AI sẽ bỏ qua. Bạn cần tự chấm thủ công các câu này sau khi AI chấm xong.
          </div>
        ) : null}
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
            style={{ background: '#4f46e5', borderColor: '#4f46e5', padding: '0 24px' }}
          >
            Bắt đầu
          </Button>
        </div>
      </div>
    </div>
  )
}
