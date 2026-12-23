import { FileTextFilled, MoreOutlined } from '@ant-design/icons'
import { Dropdown } from 'antd'
import type { MaterialFile, ViewMode } from '../../../types/assignmentBank.types'
import { formatDate } from '../../../utils/assignmentBank.utils'

import type { HTMLAttributes } from 'react'

interface MaterialFileCardProps {
  file: MaterialFile
  viewMode?: ViewMode
  onClick?: (file: MaterialFile) => void
  onDelete?: (file: MaterialFile) => void
  onReuse?: (file: MaterialFile) => void
  onMove?: () => void
  dragProps?: HTMLAttributes<HTMLDivElement>
}

/** "Toán 9A · 12 câu · đã giao lại 2 lần" (parts that are known only). */
export function bankFileMeta(file: MaterialFile): string {
  return [
    file.className,
    file.questionCount ? `${file.questionCount} câu` : null,
    file.reuseCount ? `đã giao lại ${file.reuseCount} lần` : null,
  ].filter(Boolean).join(' · ')
}

export function MaterialFileCard({ file, viewMode = 'grid', onClick, onDelete, onReuse, onMove, dragProps }: MaterialFileCardProps) {
  const menuItems = [
    { key: 'preview', label: 'Xem chi tiết', onClick: () => onClick?.(file) },
    ...(onReuse ? [{ key: 'reuse', label: 'Giao lại', onClick: () => onReuse(file) }] : []),
    ...(onMove ? [{ key: 'move', label: 'Di chuyển', onClick: onMove }] : []),
    ...(onDelete ? [{ key: 'delete', danger: true, label: 'Gỡ khỏi kho', onClick: () => onDelete(file) }] : []),
  ]
  const meta = bankFileMeta(file)

  if (viewMode === 'list') {
    return (
      <div {...dragProps} className="material-file-row" onClick={() => onClick?.(file)} role="button" tabIndex={0}>
        <div className="material-file-row__badge">
          <FileTextFilled className="material-file-row__badge-icon" />
        </div>
        <div className="material-file-row__title" title={file.title}>
          {file.title}
        </div>
        <div className="material-file-row__date">{meta ? `${meta} · ` : ''}{formatDate(file.createdAt)}</div>
        <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
          <button
            type="button"
            className="material-file-card__more-btn"
            aria-label="Thao tác bài tập"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreOutlined />
          </button>
        </Dropdown>
      </div>
    )
  }

  return (
    <div {...dragProps} className="material-file-card" onClick={() => onClick?.(file)} role="button" tabIndex={0}>
      <div className="material-file-card__preview-frame">
        <FileTextFilled aria-hidden="true" style={{ fontSize: 64, color: '#17447a' }} />
      </div>

      <div className="material-file-card__footer">
        <div className="material-file-card__badge">
          <FileTextFilled className="material-file-card__badge-icon" />
        </div>

        <div className="material-file-card__meta">
          <h5 className="material-file-card__title" title={file.title}>
            {file.title}
          </h5>
          <div className="material-file-card__subinfo">
            <span>{formatDate(file.createdAt)}</span>
            {meta && <span className="material-file-card__bank-meta" title={meta}>{meta}</span>}
          </div>
        </div>

        <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
          <button
            type="button"
            className="material-file-card__more-btn"
            aria-label="Thao tác bài tập"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreOutlined />
          </button>
        </Dropdown>
      </div>
    </div>
  )
}
