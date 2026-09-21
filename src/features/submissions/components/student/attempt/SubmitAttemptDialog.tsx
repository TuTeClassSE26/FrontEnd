import { Modal } from 'antd'

export function SubmitAttemptDialog({ open, answered, total, submitting, onCancel, onConfirm }: { open: boolean; answered: number; total: number; submitting: boolean; onCancel: () => void; onConfirm: () => void }) {
  const unanswered = total - answered
  return (
    <Modal
      centered
      open={open}
      destroyOnHidden
      title="Xác nhận nộp bài"
      okText="Nộp bài"
      cancelText="Tiếp tục làm"
      confirmLoading={submitting}
      onCancel={onCancel}
      onOk={onConfirm}
    >
      <div className="attempt-submit-dialog">
        <p>Bạn đã hoàn thành <strong>{answered}/{total} câu</strong>.</p>
        {unanswered > 0 && (
          <p className="warning">Còn {unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài?</p>
        )}
        <small>Sau khi nộp, bạn không thể thay đổi câu trả lời.</small>
      </div>
    </Modal>
  )
}
