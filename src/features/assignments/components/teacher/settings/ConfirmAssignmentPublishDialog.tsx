import { Modal } from 'antd'

interface ConfirmAssignmentPublishDialogProps {
  open: boolean
  loading: boolean
  examName: string
  issueCount: number
  requiresVerification: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmAssignmentPublishDialog(props: ConfirmAssignmentPublishDialogProps) {
  return (
    <Modal
      centered
      destroyOnHidden
      title="Xác nhận và xuất bản"
      open={props.open}
      okText={props.requiresVerification ? 'Xác nhận và xuất bản' : 'Thử xuất bản lại'}
      cancelText="Quay lại"
      confirmLoading={props.loading}
      onCancel={props.onCancel}
      onOk={props.onConfirm}
    >
      <p><strong>{props.examName}</strong> sẽ được phát hành dưới dạng bài kiểm tra.</p>
      {props.requiresVerification && <p>Sau khi xác nhận, nội dung đề sẽ bị khóa chỉnh sửa.</p>}
      {props.issueCount > 0 && (
        <p>Đề còn {props.issueCount} vấn đề cần lưu ý. Bạn xác nhận đã kiểm tra và muốn tiếp tục?</p>
      )}
    </Modal>
  )
}
