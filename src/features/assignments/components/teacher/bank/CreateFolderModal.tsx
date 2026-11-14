import { FolderAddOutlined } from '@ant-design/icons'
import { Input, Modal } from 'antd'
import { useState } from 'react'

interface CreateFolderModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (folderName: string) => Promise<boolean>
  pending?: boolean
  initialName?: string
  title?: string
  submitLabel?: string
}

export function CreateFolderModal({ open, onClose, onSubmit, pending = false, initialName = '', title = 'Tạo thư mục mới', submitLabel = 'Tạo thư mục' }: CreateFolderModalProps) {
  const [folderName, setFolderName] = useState(initialName)
  const [error, setError] = useState('')

  const handleOk = async () => {
    if (pending) return
    if (!folderName.trim()) {
      setError('Vui lòng nhập tên thư mục')
      return
    }
    if (!await onSubmit(folderName.trim())) {
      setError('Chưa lưu được thư mục. Kiểm tra tên hoặc tải lại dữ liệu rồi thử lại.')
      return
    }
    setFolderName('')
    setError('')
    onClose()
  }

  const handleCancel = () => {
    if (pending) return
    setFolderName('')
    setError('')
    onClose()
  }

  return (
    <Modal
      centered
      open={open}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a' }}>
          <FolderAddOutlined style={{ color: '#f59e0b', fontSize: 20 }} />
          <span>{title}</span>
        </div>
      }
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={pending}
      cancelButtonProps={{ disabled: pending }}
      closable={!pending}
      mask={{ closable: !pending }}
      okText={submitLabel}
      cancelText="Hủy"
      okButtonProps={{ style: { background: '#0f172a', borderColor: '#0f172a' } }}
    >
      <div style={{ marginTop: 16 }}>
        <label htmlFor="folder-name-input" style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#334155' }}>
          Tên thư mục <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <Input
          id="folder-name-input"
          placeholder="Ví dụ: Bài tập Toán đại số..."
          value={folderName}
          maxLength={255}
          disabled={pending}
          onChange={(e) => {
            setFolderName(e.target.value)
            if (error) setError('')
          }}
          onPressEnter={handleOk}
          status={error ? 'error' : ''}
          autoFocus
        />
        {error && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{error}</span>}
      </div>
    </Modal>
  )
}
