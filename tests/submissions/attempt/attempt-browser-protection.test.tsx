import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAttemptBrowserEvents } from '@/features/submissions/hooks/student/useAttemptBrowserEvents'

describe('attempt browser protection', () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

  it('exempts file selection, then resumes reporting after selection or cancellation', () => {
    const report = vi.fn()
    const { result } = renderHook(() => useAttemptBrowserEvents({ enabled: true, onViolationSignal: report }))
    act(() => result.current.beginFilePicker())
    act(() => window.dispatchEvent(new Event('blur')))
    expect(report).not.toHaveBeenCalled()
    act(() => result.current.endFilePicker())
    expect(result.current.resumeRequired).toBe(true)
    act(() => window.dispatchEvent(new Event('blur')))
    expect(report).toHaveBeenCalledWith('WINDOW_BLUR', expect.any(String))
  })

  it('keeps the picker exemption until selection ends regardless of elapsed time', () => {
    vi.useFakeTimers()
    const report = vi.fn()
    const { result } = renderHook(() => useAttemptBrowserEvents({ enabled: true, onViolationSignal: report }))
    act(() => result.current.beginFilePicker())
    act(() => vi.advanceTimersByTime(300000))
    expect(result.current.resumeRequired).toBe(false)
    expect(report).not.toHaveBeenCalled()
    act(() => window.dispatchEvent(new Event('blur')))
    expect(report).not.toHaveBeenCalled()
    act(() => result.current.endFilePicker())
    act(() => window.dispatchEvent(new Event('blur')))
    expect(report).toHaveBeenCalled()
  })

  it('exempts picker fullscreen/visibility events but still reports cut', () => {
    const report = vi.fn()
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: document.documentElement })
    const { result, unmount } = renderHook(() => useAttemptBrowserEvents({ enabled: true, onViolationSignal: report }))
    act(() => result.current.beginFilePicker())
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    act(() => {
      document.dispatchEvent(new Event('fullscreenchange'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(report).not.toHaveBeenCalled()
    act(() => document.body.dispatchEvent(new Event('cut', { bubbles: true })))
    expect(report).toHaveBeenCalledWith('CUT_ATTEMPT', expect.any(String))
    act(() => result.current.endFilePicker())
    expect(result.current.resumeRequired).toBe(true)
    unmount()
    Reflect.deleteProperty(document, 'fullscreenElement')
    Reflect.deleteProperty(document, 'hidden')
  })

  it('keeps the resume popup when fullscreen is rejected', async () => {
    const request = vi.fn().mockRejectedValue(new Error('Denied'))
    Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: request })
    const { result } = renderHook(() => useAttemptBrowserEvents({ enabled: true, sessionKey: 'attempt', onViolationSignal: vi.fn() }))
    await act(async () => { await result.current.enterFullscreen() })
    expect(result.current.resumeRequired).toBe(true)
    expect(result.current.resumeError).toBeTruthy()
    request.mockResolvedValue(undefined)
    await act(async () => { await result.current.enterFullscreen() })
    expect(result.current.resumeRequired).toBe(false)
    Reflect.deleteProperty(document.documentElement, 'requestFullscreen')
  })

  it('finishes a picker on return even if no change or cancel event arrives', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useAttemptBrowserEvents({ enabled: true, onViolationSignal: vi.fn() }))
    act(() => result.current.beginFilePicker())
    act(() => window.dispatchEvent(new Event('focus')))
    act(() => vi.advanceTimersByTime(300))
    expect(result.current.resumeRequired).toBe(true)
  })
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
