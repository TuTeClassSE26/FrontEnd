import type { HTMLAttributes } from 'react'
import {
  AppstoreOutlined,
  FileTextOutlined,
  FolderAddOutlined,
  LeftOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import type { FolderSummary, ViewMode } from '../../../types/assignmentBank.types'

interface MaterialRepositoryHeaderProps {
  currentFolder: FolderSummary | null
  folderLoading?: boolean
  pending?: boolean
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  onCreateFolderClick: () => void
  onBackToRoot?: () => void
  parentDropProps?: HTMLAttributes<HTMLDivElement>
}

export function MaterialRepositoryHeader({
  currentFolder,
  folderLoading = false,
  pending = false,
  viewMode,
  onViewModeChange,
  onCreateFolderClick,
  onBackToRoot,
  parentDropProps,
}: MaterialRepositoryHeaderProps) {
  return (
    <div className="material-repo-header">
      <div className="material-repo-header__left">
        <div className="material-repo-header__icon-badge">
          <FileTextOutlined />
        </div>

        <div className="material-repo-header__titles">
          <div className="material-repo-header__title-row">
            {currentFolder && (
              <div {...parentDropProps} style={{ display: 'inline-block' }}>
                <button
                  type="button"
                  className="material-repo-header__back-btn"
                  onClick={onBackToRoot}
                  title="Quay lại (hoặc kéo thả vào đây để di chuyển lên thư mục trước)"
                  aria-label="Quay lại tất cả"
                >
                  <LeftOutlined />
                </button>
              </div>
            )}
            <h1 className="material-repo-header__title">
              {currentFolder?.name ?? (folderLoading ? 'Đang tải thư mục…' : 'Kho bài tập')}
            </h1>
          </div>

          <p className="material-repo-header__subtitle">
            Sắp xếp bài tập đã phát hành của bạn vào các thư mục.
          </p>
        </div>
      </div>

      <div className="material-repo-header__actions">
        <button
          type="button"
          className="material-repo-btn material-repo-btn--secondary"
          onClick={onCreateFolderClick}
          disabled={pending || folderLoading}
        >
          <FolderAddOutlined aria-hidden="true" />
          <span>Tạo thư mục</span>
        </button>

        <div className="material-repo-view-switch">
          <button
            type="button"
            className={`material-repo-view-btn${viewMode === 'list' ? ' is-active' : ''}`}
            onClick={() => onViewModeChange('list')}
            aria-label="Chế độ xem danh sách"
            title="Chế độ xem danh sách"
          >
            <UnorderedListOutlined />
          </button>
          <button
            type="button"
            className={`material-repo-view-btn${viewMode === 'grid' ? ' is-active' : ''}`}
            onClick={() => onViewModeChange('grid')}
            aria-label="Chế độ xem lưới"
            title="Chế độ xem lưới"
          >
            <AppstoreOutlined />
          </button>
        </div>
      </div>
    </div>
  )
}
