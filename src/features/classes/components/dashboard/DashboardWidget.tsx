import type { ReactNode } from 'react'
import { Button, Skeleton } from 'antd'
import { ExclamationCircleOutlined } from '@ant-design/icons'

interface DashboardWidgetProps {
  title: ReactNode
  subtitle?: ReactNode
  extra?: ReactNode
  className?: string
  /** Khối đang tải lần đầu: hiện khung xương thay vì nội dung. */
  loading?: boolean
  /** Khối lỗi: chỉ khối này báo lỗi, các khối khác vẫn hiện bình thường. */
  error?: string | null
  onRetry?: () => void
  children: ReactNode
}

export function DashboardWidget({ title, subtitle, extra, className, loading, error, onRetry, children }: DashboardWidgetProps) {
  return (
    <section className={`tdash-card${className ? ` ${className}` : ''}`}>
      <header className="tdash-card__head">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {extra ? <div className="tdash-card__extra">{extra}</div> : null}
      </header>
      {loading ? <Skeleton active paragraph={{ rows: 4 }} title={false} />
        : error ? <WidgetError message={error} onRetry={onRetry} />
          : children}
    </section>
  )
}

export function WidgetError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="tdash-error" role="alert">
      <ExclamationCircleOutlined />
      <span>{message}</span>
      {onRetry ? <Button size="small" onClick={onRetry}>Thử lại</Button> : null}
    </div>
  )
}

export function WidgetEmpty({ children }: { children: ReactNode }) {
  return <p className="tdash-empty">{children}</p>
}
