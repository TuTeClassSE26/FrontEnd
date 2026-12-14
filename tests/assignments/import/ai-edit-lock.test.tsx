import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AiEditLock } from '@/features/assignments/components/teacher/editor/AiEditLock'

describe('AiEditLock', () => {
  afterEach(() => vi.useRealTimers())

  it('covers the page and asks before a reload while AI is editing', () => {
    const { rerender } = render(<AiEditLock active message="AI đang sửa câu hỏi…" />)
    expect(screen.getByRole('alertdialog', { name: 'AI đang sửa câu hỏi' })).toBeInTheDocument()

    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)

    rerender(<AiEditLock active={false} message="AI đang sửa câu hỏi…" />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    const after = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(false)
  })

  it('stops the page shortcuts and offers to stop waiting after a while', () => {
    vi.useFakeTimers()
    const onCancel = vi.fn()
    const shortcut = vi.fn()
    document.addEventListener('keydown', shortcut)
    render(<AiEditLock active message="AI đang sửa câu hỏi…" onCancel={onCancel} />)

    fireEvent.keyDown(document, { key: 'ArrowRight' })
    expect(shortcut).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Thôi chờ' })).not.toBeInTheDocument()

    act(() => vi.advanceTimersByTime(21_000))
    fireEvent.click(screen.getByRole('button', { name: 'Thôi chờ' }))
    expect(onCancel).toHaveBeenCalled()
    document.removeEventListener('keydown', shortcut)
  })
})
