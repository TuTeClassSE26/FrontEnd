import { UploadOutlined } from '@ant-design/icons'
import { Input, Modal, Select, Upload } from 'antd'
import { useState } from 'react'
import type { MaterialFile, MaterialFolder, UploadMaterialInput } from '../../types/material.types'

interface UploadMaterialModalProps {
  open: boolean
  folders: MaterialFolder[]
  currentFolderId: string | null
  onClose: () => void
  onSubmit: (input: UploadMaterialInput) => void
}

export function UploadMaterialModal({
  open,
  folders,
  currentFolderId,
  onClose,
  onSubmit,
}: UploadMaterialModalProps) {
  const [title, setTitle] = useState('')
  const [targetFolderId, setTargetFolderId] = useState<string | null>(currentFolderId)
  const [subjectCategory, setSubjectCategory] = useState<MaterialFile['subjectCategory']>('math')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState('')

  const handleOk = () => {
    if (!title.trim()) {
      setError('Vui lòng nhập tên bài tập')
      return
    }
    onSubmit({
      title: title.trim(),
      folderId: targetFolderId,
      file: selectedFile,
      fileType: selectedFile?.name.endsWith('.pdf') ? 'PDF' : 'DOCX',
      subjectCategory,
    })
    setTitle('')
    setSelectedFile(null)
    setError('')
    onClose()
  }

  const handleCancel = () => {
    setTitle('')
    setSelectedFile(null)
    setError('')
    onClose()
  }

  return (
    <Modal
      centered
      open={open}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a' }}>
          <UploadOutlined style={{ color: '#ea580c', fontSize: 20 }} />
          <span>Tải bài tập mới lên kho</span>
        </div>
      }
      onOk={handleOk}
      onCancel={handleCancel}
      okText="Tải bài tập lên"
      cancelText="Hủy"
      okButtonProps={{ style: { background: '#ea580c', borderColor: '#ea580c' } }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
        <div>
          <label htmlFor="material-title-input" style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#334155' }}>
            Tên bài tập / tài liệu <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <Input
            id="material-title-input"
            placeholder="Ví dụ: Bài tập Chương 1 - Đại số..."
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              if (error) setError('')
            }}
            status={error ? 'error' : ''}
            autoFocus
          />
          {error && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{error}</span>}
        </div>

        <div>
          <label htmlFor="material-category-select" style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#334155' }}>
            Môn học / Loại nội dung
          </label>
          <Select
            id="material-category-select"
            style={{ width: '100%' }}
            value={subjectCategory}
            onChange={(val) => setSubjectCategory(val as MaterialFile['subjectCategory'])}
            options={[
              { value: 'math', label: 'Toán học (Đại số / Giải tích)' },
              { value: 'english', label: 'Tiếng Anh (English Assignment)' },
              { value: 'literature', label: 'Ngữ văn (Văn học)' },
              { value: 'physics', label: 'Vật lý (Dao động)' },
              { value: 'circuits', label: 'Vật lý (Mạch điện)' },
              { value: 'chemistry', label: 'Hóa học' },
              { value: 'math_advanced', label: 'Toán nâng cao (Đồ thị)' },
              { value: 'economics', label: 'Kinh tế' },
              { value: 'biology', label: 'Sinh học' },
              { value: 'history', label: 'Lịch sử' },
              { value: 'database', label: 'Cơ sở dữ liệu' },
              { value: 'computer_science', label: 'Tin học / Lập trình' },
            ]}
          />
        </div>

        <div>
          <label htmlFor="material-folder-select" style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#334155' }}>
            Lưu vào thư mục
          </label>
          <Select
            id="material-folder-select"
            style={{ width: '100%' }}
            value={targetFolderId}
            onChange={(val) => setTargetFolderId(val)}
            options={[
              { value: null, label: 'Tất cả bài tập (Thư mục gốc)' },
              ...folders.map((f) => ({ value: f.folderId, label: f.name })),
            ]}
          />
        </div>

        <div>
          <span style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#334155' }}>
            Đính kèm file tài liệu (Docx/PDF)
          </span>
          <Upload
            beforeUpload={(file) => {
              setSelectedFile(file)
              if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''))
              return false
            }}
            maxCount={1}
            onRemove={() => setSelectedFile(null)}
          >
            <button
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                background: '#f8fafc',
                cursor: 'pointer',
              }}
            >
              <UploadOutlined /> Select File (.docx, .pdf)
            </button>
          </Upload>
        </div>
      </div>
    </Modal>
  )
}
