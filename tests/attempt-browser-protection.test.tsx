import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAttemptBrowserEvents } from '@/features/submissions/hooks/student/useAttemptBrowserEvents'

describe('attempt browser protection', () => {
  it('blocks copy and paste without reporting, and removes blocking after leaving the attempt', () => {
    const report = vi.fn()
    const { rerender } = renderHook(({ enabled }) => useAttemptBrowserEvents({ enabled, onViolationSignal: report }), { initialProps: { enabled: true } })
    for (const type of ['copy', 'paste']) {
      const event = new Event(type, { bubbles: true, cancelable: true })
      document.body.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    }
    expect(report).not.toHaveBeenCalled()
    rerender({ enabled: false })
    const event = new Event('paste', { bubbles: true, cancelable: true })
    document.body.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('reports focus loss and cut but does not treat Ctrl+Shift+S as a screenshot', () => {
    const report = vi.fn()
    renderHook(() => useAttemptBrowserEvents({ enabled: true, onViolationSignal: report }))
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'S', ctrlKey: true, shiftKey: true }))
    })
    expect(report).not.toHaveBeenCalled()
    act(() => window.dispatchEvent(new Event('blur')))
    expect(report).toHaveBeenLastCalledWith('WINDOW_BLUR', expect.any(String))
    act(() => document.body.dispatchEvent(new Event('cut', { bubbles: true })))
    expect(report).toHaveBeenLastCalledWith('CUT_ATTEMPT', expect.any(String))
  })
})
