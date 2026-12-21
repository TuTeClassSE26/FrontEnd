import { CloseOutlined, FilterOutlined, LoadingOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './class-switcher.css'

export type ClassSwitcherTone = 'amber' | 'blue' | 'rose' | 'violet' | 'green' | 'teal' | 'indigo' | 'lime' | 'slate'

export interface ClassSwitcherItem {
  id: string
  name: string
  description?: string
  meta?: ReactNode
  imageUrl?: string | null
  status?: 'active' | 'completed' | 'pending'
  statusLabel?: string
  tone: ClassSwitcherTone
  unreadCount?: number
}

interface ClassSwitcherAction {
  label: string
  icon?: ReactNode
  to?: string
  onClick?: () => void
}

interface ClassSwitcherFilter {
  label: string
  onCycle: () => void
}

interface ClassSwitcherProps {
  heading: string
  drawerTitle?: string
  selectedName: string
  selectedId: string
  items: ClassSwitcherItem[]
  isOpen: boolean
  isLoading?: boolean
  error?: Error | null
  emptyMessage?: string
  filter?: ClassSwitcherFilter
  action?: ClassSwitcherAction
  variant?: 'overlay' | 'push'
  triggerPosition?: 'left' | 'right'
  subtitle?: ReactNode
  /** Tổng tin chưa đọc ở các lớp khác, hiện chấm đỏ trên nút mở danh sách lớp. */
  triggerBadge?: number
  /** Thay danh sách thẻ phẳng bằng nội dung riêng (ví dụ cây kỳ → khối → lớp). Trạng thái tải/lỗi/rỗng vẫn do ClassSwitcher xử lý theo `items`. */
  listContent?: ReactNode
  onOpen: () => void
  onClose: () => void
  onRetry?: () => void
  onSelect: (id: string) => void
}

export function ClassSwitcherCard({ item, selected, onSelect }: { item: ClassSwitcherItem; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <button
      type="button"
      className={`class-switcher__card class-switcher__card--${item.tone}${item.imageUrl ? ' has-image' : ''}${selected ? ' is-selected' : ''}`}
      onClick={() => onSelect(item.id)}
    >
      <span className="class-switcher__pin" />
      <div className="class-switcher__details">
        <strong>
          {item.name}
          {item.unreadCount ? <span className="class-switcher__unread" aria-label={`${item.unreadCount} tin chưa đọc`}>{item.unreadCount > 99 ? '99+' : item.unreadCount}</span> : null}
        </strong>
        {item.description && <span>{item.description}</span>}
        {item.meta && <small>{item.meta}</small>}
      </div>
      {item.status && <span className={`class-switcher__status class-switcher__status--${item.status}`}>{item.statusLabel}</span>}
      {item.imageUrl && <img className="class-switcher__image" src={item.imageUrl} alt="" />}
    </button>
  )
}

function Action({ action }: { action: ClassSwitcherAction }) {
  const content = <>{action.icon}{action.label}</>
  if (action.to) return <Link className="class-switcher__action" to={action.to}>{content}</Link>
  return <button className="class-switcher__action" type="button" onClick={action.onClick}>{content}</button>
}

export function ClassSwitcher({
  heading,
  drawerTitle = 'Lớp của tôi',
  selectedName,
  selectedId,
  items,
  isOpen,
  isLoading = false,
  error,
  emptyMessage = 'Không có lớp phù hợp.',
  filter,
  action,
  variant = 'overlay',
  triggerPosition = 'left',
  subtitle,
  triggerBadge = 0,
  listContent,
  onOpen,
  onClose,
  onRetry,
  onSelect,
}: ClassSwitcherProps) {
  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isOpen, onClose])

  let list: ReactNode
  if (isLoading) {
    list = <div className="class-switcher__state"><LoadingOutlined /> Đang tải lớp...</div>
  } else if (error) {
    list = <div className="class-switcher__state"><span>Không thể tải danh sách lớp.</span>{onRetry && <button type="button" onClick={onRetry}>Thử lại</button>}</div>
  } else if (items.length === 0) {
    list = <div className="class-switcher__state">{emptyMessage}</div>
  } else {
    list = listContent ?? items.map((item) => (
      <ClassSwitcherCard key={item.id} item={item} selected={item.id === selectedId} onSelect={onSelect} />
    ))
  }

  return (
    <>
      {triggerPosition === 'left' ? (
        <div className="class-switcher__trigger-wrapper">
          <button
            className="class-switcher__circle-btn"
            type="button"
            onClick={onOpen}
            aria-expanded={isOpen}
            aria-controls="class-switcher-drawer"
            aria-label={triggerBadge > 0 ? `Mở danh sách lớp, ${triggerBadge} tin chưa đọc ở lớp khác` : 'Mở danh sách lớp'}
          >
            <UnorderedListOutlined />
            {triggerBadge > 0 ? <span className="class-switcher__dot" aria-hidden="true" /> : null}
          </button>
          <div className="class-switcher__title-block">
            <h1 className="class-switcher__title-heading">
              {heading} <strong>{selectedName}</strong>
            </h1>
            {subtitle && <p className="class-switcher__subtitle">{subtitle}</p>}
          </div>
        </div>
      ) : (
        <button
          className="class-switcher__trigger"
          type="button"
          onClick={onOpen}
          aria-expanded={isOpen}
          aria-controls="class-switcher-drawer"
        >
          <h1>
            {heading} <strong>{selectedName}</strong>
          </h1>
          {triggerBadge > 0 ? <span className="class-switcher__dot class-switcher__dot--inline" aria-hidden="true" /> : null}
          <span className="class-switcher__chevron" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      )}
      {isOpen && (
        <button
          type="button"
          className={`class-switcher__overlay${variant === 'push' ? ' class-switcher__overlay--push' : ''}`}
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside id="class-switcher-drawer" className={`class-switcher__drawer${isOpen ? ' is-open' : ''}${variant === 'push' ? ' class-switcher__drawer--push' : ''}`} aria-hidden={!isOpen}>
        <header><h2>{drawerTitle}</h2><button type="button" onClick={onClose} aria-label="Đóng danh sách lớp"><CloseOutlined /></button></header>
        {filter && <button type="button" className="class-switcher__filter" onClick={filter.onCycle} aria-label={`Lọc lớp: ${filter.label}`}><FilterOutlined /> {filter.label}</button>}
        <div className="class-switcher__list">{list}{action && <Action action={action} />}</div>
      </aside>
    </>
  )
}
