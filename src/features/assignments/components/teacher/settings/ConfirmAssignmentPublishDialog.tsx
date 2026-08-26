import { Modal } from 'antd'
import type { AssignmentPublicationFormValue } from '../../../types/assignmentPublication.types'

interface ConfirmAssignmentPublishDialogProps {
  open: boolean
  loading: boolean
  value: AssignmentPublicationFormValue
  warningCount: number
  requiresVerification: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmAssignmentPublishDialog({ open, loading, value, warningCount, requiresVerification, onCancel, onConfirm }: ConfirmAssignmentPublishDialogProps) {
  return <Modal title="Xác nhận và xuất bản" open={open} okText={requiresVerification ? 'Xác nhận và xuất bản' : 'Thử xuất bản lại'} cancelText="Quay lại" confirmLoading={loading} onCancel={onCancel} onOk={onConfirm}>
    <p><strong>{value.title}</strong> sẽ được phát hành dưới dạng {value.assignmentType === 'HOMEWORK' ? 'bài tập' : 'bài kiểm tra'}.</p>
    {requiresVerification && <p>Sau khi xác nhận, nội dung đề sẽ bị khóa chỉnh sửa.</p>}
    {warningCount > 0 && <p>Đề còn {warningCount} cảnh báo. Bạn xác nhận đã kiểm tra và muốn tiếp tục?</p>}
  </Modal>
}
