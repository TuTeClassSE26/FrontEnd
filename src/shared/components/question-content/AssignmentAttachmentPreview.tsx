import { CloseOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { isUsablePreviewUrl, type AssignmentDocumentTarget } from './assignmentDocumentPreview'
import { withPdfPage } from '@/features/assignments/utils/assignmentPdfPreview'

interface Props {
  target: AssignmentDocumentTarget
  collapsed: boolean
  onToggleCollapsed: () => void
  onClose: () => void
}

export function AssignmentAttachmentPreview({ target, collapsed, onToggleCollapsed, onClose }: Props) {
  const previewUrl = target.previewUrl || (target.kind === 'pdf' ? target.url : undefined)
  const usable = isUsablePreviewUrl(previewUrl)
  const pdfSrc = usable ? withPdfPage(previewUrl!) : null
  const pendingDocx = target.kind === 'docx' && !usable

  return (
    <aside
      className={`attempt-document-preview${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Tài liệu đính kèm"
    >
      <header>
        {!collapsed && (
          <div className="attempt-document-preview__heading">
            <strong>Tài liệu</strong>
            {target.title ? <span title={target.title}>{target.title}</span> : null}
          </div>
        )}
        <div className="attempt-document-preview__actions">
          <Button
            type="text"
            icon={collapsed ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            aria-label={collapsed ? 'Hiện tài liệu' : 'Ẩn tài liệu'}
            title={collapsed ? 'Hiện tài liệu' : 'Ẩn tài liệu'}
            onClick={onToggleCollapsed}
          />
          <Button
            type="text"
            icon={<CloseOutlined />}
            aria-label="Đóng tài liệu"
            title="Đóng tài liệu"
            onClick={onClose}
          />
        </div>
      </header>
      {!collapsed && (
        pdfSrc
          ? <iframe className="attempt-document-preview__frame" title={target.title || 'Tài liệu đính kèm'} src={pdfSrc} />
          : (
            <p role="status">
              {pendingDocx
                ? 'Đang tạo bản xem PDF…'
                : target.kind === 'docx'
                  ? 'Tài liệu Word không xem trực tiếp được trong trình duyệt. File vẫn đính kèm trong câu hỏi.'
                  : 'Không tải được tài liệu đính kèm.'}
            </p>
          )
      )}
    </aside>
  )
}
