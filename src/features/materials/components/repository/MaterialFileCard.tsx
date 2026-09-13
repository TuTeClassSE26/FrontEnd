import { FileTextFilled, MoreOutlined } from '@ant-design/icons'
import { Dropdown } from 'antd'
import type { MaterialFile, ViewMode } from '../../types/material.types'
import { formatDate } from '../../utils/material.utils'
import { DocumentPreviewSvg } from './DocumentPreviewSvg'
import type { HTMLAttributes } from 'react'

interface MaterialFileCardProps {
  file: MaterialFile
  viewMode?: ViewMode
  onClick?: (file: MaterialFile) => void
  onDelete?: (file: MaterialFile) => void
  onMove?: () => void
  dragProps?: HTMLAttributes<HTMLDivElement>
}

export function MaterialFileCard({ file, viewMode = 'grid', onClick, onDelete, onMove, dragProps }: MaterialFileCardProps) {
  const menuItems = [
    { key: 'preview', label: 'Xem chi tiết', onClick: () => onClick?.(file) },
    ...(onMove ? [{ key: 'move', label: 'Di chuyển', onClick: onMove }] : []),
    ...(onDelete ? [{ key: 'delete', danger: true, label: 'Xóa bài tập', onClick: () => onDelete(file) }] : []),
  ]

  if (viewMode === 'list') {
    return (
      <div {...dragProps} className="material-file-row" onClick={() => onClick?.(file)} role="button" tabIndex={0}>
        <div className="material-file-row__badge">
          <FileTextFilled className="material-file-row__badge-icon" />
        </div>
        <div className="material-file-row__title" title={file.title}>
          {file.title}
        </div>
        <div className="material-file-row__date">{formatDate(file.createdAt)}</div>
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
        <DocumentPreviewSvg category={file.subjectCategory} />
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
