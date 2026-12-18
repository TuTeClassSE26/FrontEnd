import { Button, Spin } from 'antd'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

interface AiEditLockProps {
  /** AI is writing the proposal (or its barem): the page is locked until it is back. */
  active: boolean
  message: string
  /** Stop waiting; the request may still finish on the server and come back after a reload. */
  onCancel?: () => void
}

/**
 * Locks the whole page while "Sửa bằng AI" runs, so the teacher cannot move to another question
 * or reload and lose the AI's output: a full-screen overlay blocks every click, and the browser
 * asks before reloading or closing the tab.
 */
export function AiEditLock({ active, message, onCancel }: AiEditLockProps) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!active) return
    setSeconds(0)
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1_000)
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      // Older browsers need a value; the text itself is not shown.
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('beforeunload', warn)
    }
  }, [active])

  useEffect(() => {
    if (!active) return
    // Keyboard shortcuts of the page (next/previous question) must not fire behind the overlay.
    const stop = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ') return
      event.stopPropagation()
    }
    window.addEventListener('keydown', stop, true)
    return () => window.removeEventListener('keydown', stop, true)
  }, [active])

  if (!active) return null
  return createPortal(
    <div
      className="teacher-ai-edit-lock"
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label="AI đang sửa câu hỏi"
    >
      <div className="teacher-ai-edit-lock__card">
        <Spin size="large" />
        <strong>{message}</strong>
        <p>Vui lòng không chuyển sang câu khác hoặc tải lại trang cho đến khi AI trả kết quả.</p>
        <span className="teacher-ai-edit-lock__time">{seconds} giây</span>
        {onCancel && seconds >= 20 ? (
          <Button size="small" onClick={onCancel}>Thôi chờ</Button>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
