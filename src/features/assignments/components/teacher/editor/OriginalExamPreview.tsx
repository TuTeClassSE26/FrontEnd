import { EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { withPdfPage } from '../../../utils/assignmentPdfPreview'

interface OriginalExamPreviewProps {
  fileName: string
  previewUrl: string | null
  pageNumber?: number | null
  collapsed: boolean
  onToggleCollapsed: () => void
}

export function OriginalExamPreview({
  fileName,
  previewUrl,
  pageNumber,
  collapsed,
  onToggleCollapsed,
}: OriginalExamPreviewProps) {
  const src = previewUrl ? withPdfPage(previewUrl, pageNumber) : null

  return (
    <section className={`teacher-exam-import__source${collapsed ? ' is-collapsed' : ''}`} aria-label="Đề gốc">
      <header>
        {!collapsed && (
          <div className="teacher-exam-import__preview-heading">
            <strong>Đề gốc</strong>
            {fileName ? <span title={fileName}>{fileName}</span> : null}
          </div>
        )}
        <div className="teacher-exam-import__preview-actions">
          <Button
            type="text"
            icon={collapsed ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            aria-label={collapsed ? 'Hiện đề gốc' : 'Ẩn đề gốc'}
            title={collapsed ? 'Hiện đề gốc' : 'Ẩn đề gốc'}
            onClick={onToggleCollapsed}
          />
        </div>
      </header>
      {!collapsed && (
        src
          ? <iframe className="teacher-exam-import__source-frame" title="Đề gốc" src={src} />
          : <p className="teacher-exam-import__student-preview-empty">Không có bản xem đề gốc.</p>
      )}
    </section>
  )
}
