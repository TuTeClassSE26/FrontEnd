import type { HTMLAttributes, ReactNode } from 'react'
import { Button } from 'antd'
import {
  AppstoreOutlined,
  FileTextOutlined,
  FolderAddOutlined,
  FolderOpenOutlined,
  FolderOutlined,
  HomeOutlined,
  LeftOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import type { FolderSummary, ViewMode } from '../../../types/assignmentBank.types'

export interface BreadcrumbItem {
  id: string | null
  name: string
}

interface MaterialRepositoryHeaderProps {
  currentFolder: Pick<FolderSummary, 'folderId' | 'parentFolderId' | 'name'> | null
  title?: string
  subtitle?: string
  folderLoading?: boolean
  pending?: boolean
  viewMode?: ViewMode
  onViewModeChange?: (mode: ViewMode) => void
  onCreateFolderClick?: () => void
  onBackToRoot?: () => void
  parentDropProps?: HTMLAttributes<HTMLDivElement>
  activeTab?: 'materials' | 'assignments'
  onTabChange?: (tab: 'materials' | 'assignments') => void
  breadcrumbs?: BreadcrumbItem[]
  onNavigateBreadcrumb?: (folderId: string | null) => void
  rootTitle?: string
  /** Hide the folder name heading (the breadcrumb already shows it); the back button stays. */
  hideFolderTitle?: boolean
  /** Hide the "<" back button; the breadcrumb is then the way back. */
  hideBackButton?: boolean
  /** Rendered right under the action buttons, e.g. a search/filter toolbar. */
  actionsFooter?: ReactNode
}

export function MaterialRepositoryHeader({
  currentFolder,
  title = 'Kho bài tập',
  subtitle = 'Sắp xếp bài tập đã phát hành của bạn vào các thư mục.',
  folderLoading = false,
  pending = false,
  viewMode,
  onViewModeChange,
  onCreateFolderClick,
  onBackToRoot,
  parentDropProps,
  activeTab,
  onTabChange,
  breadcrumbs,
  onNavigateBreadcrumb,
  rootTitle,
  hideFolderTitle = false,
  hideBackButton = false,
  actionsFooter,
}: MaterialRepositoryHeaderProps) {
  const rootName = rootTitle || title
  const effectiveBreadcrumbs: BreadcrumbItem[] = (breadcrumbs && breadcrumbs.length > 0)
    ? breadcrumbs
    : (currentFolder ? [{ id: currentFolder.folderId, name: currentFolder.name }] : [])

  const showBreadcrumbs = Boolean(currentFolder || (breadcrumbs && breadcrumbs.length > 0))

  return (
    <div className="material-repo-header">
      <div className="material-repo-header__left">
        <div className="material-repo-header__icon-badge">
          <FileTextOutlined />
        </div>

        <div className="material-repo-header__titles">
          {showBreadcrumbs && (
            <nav className="material-repo-breadcrumbs" aria-label="Đường dẫn thư mục">
              <button
                type="button"
                className="material-repo-breadcrumb-item material-repo-breadcrumb-link"
                onClick={() => onNavigateBreadcrumb?.(null)}
                title={`Về ${rootName}`}
              >
                <HomeOutlined className="material-repo-breadcrumb-icon" />
                <span>{rootName}</span>
              </button>

              {effectiveBreadcrumbs.map((crumb, idx) => {
                const isLast = idx === effectiveBreadcrumbs.length - 1
                return (
                  <span key={crumb.id || idx} className="material-repo-breadcrumb-step">
                    <span className="material-repo-breadcrumb-separator" aria-hidden="true">
                      /
                    </span>
                    {isLast ? (
                      <span
                        className="material-repo-breadcrumb-item material-repo-breadcrumb-current"
                        aria-current="page"
                        title={crumb.name}
                      >
                        <FolderOpenOutlined className="material-repo-breadcrumb-icon" />
                        <span className="material-repo-breadcrumb-text">{crumb.name}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="material-repo-breadcrumb-item material-repo-breadcrumb-link"
                        onClick={() => onNavigateBreadcrumb?.(crumb.id)}
                        title={`Mở thư mục ${crumb.name}`}
                      >
                        <FolderOutlined className="material-repo-breadcrumb-icon" />
                        <span className="material-repo-breadcrumb-text">{crumb.name}</span>
                      </button>
                    )}
                  </span>
                )
              })}
            </nav>
          )}

          <div className="material-repo-header__title-row">
            {currentFolder && !hideBackButton && (
              <div {...parentDropProps} style={{ display: 'inline-block' }}>
                <button
                  type="button"
                  className="material-repo-header__back-btn"
                  onClick={onBackToRoot}
                  title="Quay lại thư mục trước (hoặc kéo thả vào đây để di chuyển lên)"
                  aria-label="Quay lại tất cả"
                >
                  <LeftOutlined />
                </button>
              </div>
            )}
            {!(hideFolderTitle && currentFolder) && (
              <h1 className="material-repo-header__title">
                {currentFolder?.name ?? (folderLoading ? 'Đang tải thư mục…' : title)}
              </h1>
            )}
          </div>

          {subtitle && (
            <p className="material-repo-header__subtitle">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="material-repo-header__right">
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
      {actionsFooter}
      </div>
    </div>
  )
}

