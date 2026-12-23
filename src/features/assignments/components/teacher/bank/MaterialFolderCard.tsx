import { FolderFilled, MoreOutlined } from '@ant-design/icons'
import { Dropdown } from 'antd'
import type { MaterialFolder } from '../../../types/assignmentBank.types'
import type { HTMLAttributes } from 'react'

interface MaterialFolderCardProps {
  folder: MaterialFolder
  isSelected?: boolean
  onClick: () => void
  onRename?: (folder: MaterialFolder) => void
  onDelete?: (folder: MaterialFolder) => void
  onMove?: () => void
  dragProps?: HTMLAttributes<HTMLDivElement>
}

export function MaterialFolderCard({ folder, isSelected = false, onClick, onRename, onDelete, onMove, dragProps }: MaterialFolderCardProps) {
  const menuItems = [
    { key: 'open', label: 'Mở thư mục', onClick: () => onClick() },
    ...(onMove ? [{ key: 'move', label: 'Di chuyển', onClick: onMove }] : []),
    ...(onRename ? [{ key: 'rename', label: 'Đổi tên', onClick: () => onRename(folder) }] : []),
    ...(onDelete ? [{ key: 'delete', danger: true, label: 'Xóa thư mục', onClick: () => onDelete(folder) }] : []),
  ]

  return (
    <div
      {...dragProps}
      className={`material-folder-card${isSelected ? ' is-selected' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
    >
      <div className="material-folder-card__icon-wrap">
        <FolderFilled className="material-folder-card__folder-icon" />
      </div>

      <div className="material-folder-card__content">
        <h4 className="material-folder-card__title" title={folder.name}>
          {folder.name}
        </h4>
      </div>

      <Dropdown
        menu={{ items: menuItems }}
        trigger={['click']}
        placement="bottomRight"
      >
        <button
          type="button"
          className="material-folder-card__more-btn"
          aria-label="Thao tác thư mục"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreOutlined />
        </button>
      </Dropdown>
    </div>
  )
}
