import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ReloadOutlined, WarningOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useLocation } from 'react-router-dom'
import { createLogger } from '@/services/logger'
import './app-error-boundary.css'

const logger = createLogger('AppErrorBoundary')

interface ApplicationErrorBoundaryProps {
  children: ReactNode
  resetKey: string
}

interface ApplicationErrorBoundaryState {
  hasError: boolean
}

class ApplicationErrorBoundary extends Component<ApplicationErrorBoundaryProps, ApplicationErrorBoundaryState> {
  state: ApplicationErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ApplicationErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error('render.failed', {
      error,
      componentStackAvailable: Boolean(info.componentStack),
      path: window.location.pathname,
    })
  }

  componentDidUpdate(previousProps: ApplicationErrorBoundaryProps) {
    if (this.state.hasError && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="app-error-boundary" role="alert">
        <section className="app-error-boundary__card">
          <span className="app-error-boundary__icon" aria-hidden="true"><WarningOutlined /></span>
          <h1>Trang này đang gặp sự cố</h1>
          <p>Bạn có thể tải lại trang để tiếp tục. Nếu vừa chuyển trang, nút Quay lại của trình duyệt vẫn có thể đưa bạn về màn hình trước.</p>
          <Button type="primary" icon={<ReloadOutlined />} onClick={() => window.location.reload()}>
            Tải lại trang
          </Button>
        </section>
      </main>
    )
  }
}

export function AppErrorBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()
  const resetKey = `${location.pathname}${location.search}${location.hash}`
  return <ApplicationErrorBoundary resetKey={resetKey}>{children}</ApplicationErrorBoundary>
}
