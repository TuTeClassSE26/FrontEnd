import { CloudUploadOutlined, DatabaseOutlined, RobotOutlined } from '@ant-design/icons'
import { Modal, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import './teacher-assignment-list.css'

interface AssignmentSourceChooserModalProps {
  open: boolean
  importPath: string
  aiGeneratePath: string
  onClose: () => void
}

export function AssignmentSourceChooserModal({
  open,
  importPath,
  aiGeneratePath,
  onClose,
}: AssignmentSourceChooserModalProps) {
  const navigate = useNavigate()

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title="Chọn cách tạo bài tập"
      destroyOnClose
      className="teacher-assignments__source-modal"
    >
      <div className="teacher-assignments__source-options">
        <button
          type="button"
          className="teacher-assignments__source-card"
          onClick={() => {
            onClose()
            void message.info('Ngân hàng đề đang được phát triển. Vui lòng dùng tải file hoặc tạo bằng AI.')
          }}
        >
          <DatabaseOutlined />
          <strong>Từ ngân hàng đề</strong>
          <span>Chọn đề có sẵn trong kho câu hỏi (sắp ra mắt).</span>
        </button>
        <button
          type="button"
          className="teacher-assignments__source-card"
          onClick={() => {
            onClose()
            navigate(importPath)
          }}
        >
          <CloudUploadOutlined />
          <strong>Upload file đề có sẵn</strong>
          <span>Tải PDF/DOCX để AI trích xuất câu hỏi và xem trước đề gốc.</span>
        </button>
        <button
          type="button"
          className="teacher-assignments__source-card"
          onClick={() => {
            onClose()
            navigate(aiGeneratePath)
          }}
        >
          <RobotOutlined />
          <strong>Tạo bằng AI</strong>
          <span>Cấu hình chủ đề, số câu MCQ/tự luận để AI soạn đề mới.</span>
        </button>
      </div>
    </Modal>
  )
}
