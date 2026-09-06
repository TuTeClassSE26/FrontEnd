import { CheckCircleFilled, FileTextOutlined } from '@ant-design/icons'

export function UploadedFileSummary({ file }: { file: File }) {
  return <div className="teacher-exam-import__file-card">
    <span><FileTextOutlined /></span>
    <div><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB · Sẵn sàng tải lên</small></div>
    <CheckCircleFilled />
  </div>
}
