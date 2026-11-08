import type { ReactNode } from 'react'
import { CloseOutlined } from '@ant-design/icons'
import { Drawer, Modal } from 'antd'

interface Props {
  title: ReactNode
  /** Extra controls placed on the right of the header, before the close button. */
  headerExtra?: ReactNode
  footer?: ReactNode
  width?: number
  /** Small confirmations stay centered; every edit form slides in from the right. */
  centered?: boolean
  /** Keep the dimmed backdrop (wide forms that cover the page instead of pushing it). */
  overlay?: boolean
  onClose: () => void
  children: ReactNode
}

/** One dialog shell for every edit form of the build step (task, question, session, reward, confirm). */
export function LearningPathModal({ title, headerExtra, footer, width = 560, centered = false, overlay = false, onClose, children }: Props) {
  const head = (
    <div className="lp-m-head">
      <b>{title}</b>
      {headerExtra}
    </div>
  )
  if (centered) {
    return (
      <Modal open centered width={width} footer={null} className="lp-m" onCancel={onClose} title={head}>
        <div className="lp-m-body">{children}</div>
        {footer && <div className="lp-m-footer">{footer}</div>}
      </Modal>
    )
  }
  return (
    <Drawer
      open
      placement="right"
      mask={overlay}
      size={`min(${width}px, 100vw)`}
      rootClassName="lp-m lp-m-drawer"      onClose={onClose}
      closable={false}
      footer={footer ? <div className="lp-m-footer">{footer}</div> : null}
    >
      {/* The heading lives inside the scrolling area on purpose: it moves away with the content, only the footer stays. */}
      <div className="lp-m-head lp-m-head--inline">
        <b>{title}</b>
        <span className="lp-m-head-actions">
          {headerExtra}
          <button type="button" className="lp-m-close" aria-label="Đóng" onClick={onClose}>
            <CloseOutlined aria-hidden="true" />
          </button>
        </span>
      </div>
      <div className="lp-m-body">{children}</div>
    </Drawer>
  )
}
