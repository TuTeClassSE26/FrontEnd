import { Button } from 'antd'
import {
  AppstoreOutlined,
  FileTextOutlined,
  FolderAddOutlined,
  LeftOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import type { FolderSummary, ViewMode } from '../../types/material.types'

interface MaterialRepositoryHeaderProps {
  currentFolder: FolderSummary | null
  title?: string
  subtitle?: string
  folderLoading?: boolean
  pending?: boolean
  viewMode?: ViewMode
  onViewModeChange?: (mode: ViewMode) => void
  onCreateFolderClick?: () => void
  onBackToRoot?: () => void
  activeTab?: 'materials' | 'assignments'
  onTabChange?: (tab: 'materials' | 'assignments') => void
}

export function MaterialRepositoryHeader({
  currentFolder,
  title = 'Kho Tài liệu',
  subtitle = 'Sắp xếp tài liệu của bạn vào thư mục. Kéo thả để di chuyển hoặc thêm file.',
  folderLoading = false,
  pending = false,
  viewMode,
  onViewModeChange,
  onCreateFolderClick,
  onBackToRoot,
  activeTab,
  onTabChange,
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
              <button
                type="button"
                className="material-repo-header__back-btn"
                onClick={onBackToRoot}
                title="Quay lại tất cả"
                aria-label="Quay lại tất cả"
              >
                <LeftOutlined />
              </button>
            )}
            <h1 className="material-repo-header__title">
              {currentFolder?.name ?? (folderLoading ? 'Đang tải thư mục…' : title)}
            </h1>
          </div>

          {subtitle && (
            <p className="material-repo-header__subtitle">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="material-repo-header__actions">
        {onTabChange && (
          <nav className="material-library-switch" aria-label="Chuyển kho">
            <Button
              type={activeTab === 'materials' ? 'primary' : 'default'}
              aria-pressed={activeTab === 'materials'}
              onClick={() => onTabChange('materials')}
            >
              Tài liệu
            </Button>
            <Button
              type={activeTab === 'assignments' ? 'primary' : 'default'}
              aria-pressed={activeTab === 'assignments'}
              onClick={() => onTabChange('assignments')}
            >
              Bài tập
            </Button>
          </nav>
        )}

        {onCreateFolderClick && (
          <button
            type="button"
            className="material-repo-btn material-repo-btn--secondary"
            onClick={onCreateFolderClick}
            disabled={pending || folderLoading}
          >
            <FolderAddOutlined aria-hidden="true" />
            <span>Tạo thư mục</span>
          </button>
        )}

        {onViewModeChange && viewMode && (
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
        )}
      </div>
    </div>
  )
}

