import { DownOutlined } from '@ant-design/icons'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import './workspace-dock.css'

export type WorkspaceDockTone = 'green' | 'blue' | 'rose' | 'violet' | 'amber'

export type WorkspaceDockItem = {
  label: string
  icon: ReactNode
  tone: WorkspaceDockTone
  to?: string
  end?: boolean
  current?: boolean
  badge?: string
}

interface WorkspaceDockProps {
  ariaLabel: string
  items: WorkspaceDockItem[]
  storageKey: string
  compact?: boolean
}

const INACTIVITY_TIMEOUT_MS = 10000

export function WorkspaceDock({ ariaLabel, items, storageKey, compact = false }: WorkspaceDockProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const resetAutoCollapseTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      setIsCollapsed(true)
      window.localStorage.setItem(storageKey, 'true')
    }, INACTIVITY_TIMEOUT_MS)
  }

  const clearAutoCollapseTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => {
    const savedState = window.localStorage.getItem(storageKey) === 'true'
    setIsCollapsed(savedState)
    if (!savedState) {
      resetAutoCollapseTimer()
    }

    return () => {
      clearAutoCollapseTimer()
    }
  }, [storageKey])

  const toggle = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setIsCollapsed((current) => {
      const next = !current
      window.localStorage.setItem(storageKey, String(next))
      if (next) {
        clearAutoCollapseTimer()
      } else {
        resetAutoCollapseTimer()
      }
      return next
    })
  }

  const handleMouseEnter = () => {
    if (isCollapsed) {
      setIsCollapsed(false)
      window.localStorage.setItem(storageKey, 'false')
    }
    resetAutoCollapseTimer()
  }

  const handleMouseLeave = () => {
    resetAutoCollapseTimer()
  }

  return (
    <div
      className={`workspace-dock-shell${isCollapsed ? ' is-collapsed' : ''}${compact ? ' is-compact' : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={resetAutoCollapseTimer}
      style={{
        '--workspace-dock-width': `${items.length * 50 + 100}px`,
        '--workspace-dock-nav-width': `${items.length * 50 - 8}px`,
      } as CSSProperties}
    >
      <div className="workspace-dock">
        <svg className="workspace-dock__cradle" viewBox="0 0 524 56" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 56 0 L 468 0 A 26 26 0 0 1 494 26 A 30 30 0 0 0 524 56 L 0 56 A 30 30 0 0 0 30 26 A 26 26 0 0 1 56 0 Z" />
        </svg>
        <nav className="workspace-dock__nav" aria-label={ariaLabel}>
          {items.map((item) => item.to ? (
            <NavLink key={item.label} to={item.to} end={item.end} className={({ isActive }) => `workspace-dock__item tone-${item.tone}${(item.current ?? isActive) ? ' is-active' : ''}`} title={item.label}>
              {item.icon}<span>{item.label}</span>
              {item.badge ? <em className="workspace-dock__badge">{item.badge}</em> : null}
            </NavLink>
          ) : (
            <button key={item.label} type="button" className={`workspace-dock__item tone-${item.tone}`} disabled title="Đang phát triển">
              {item.icon}<span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <button type="button" className="workspace-dock__toggle" onClick={toggle} aria-label={isCollapsed ? 'Mở thanh điều hướng nhanh' : 'Thu gọn thanh điều hướng nhanh'}>
        <DownOutlined />
      </button>
    </div>
  )
}
