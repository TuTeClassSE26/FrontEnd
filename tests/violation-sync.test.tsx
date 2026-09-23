import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAttemptAntiCheat } from '@/features/submissions/hooks/student/useAttemptAntiCheat'
import { reportStudentViolation } from '@/features/submissions/api/studentAttempts.api'
import type { ViolationResponse } from '@/features/submissions/types/antiCheat.types'

vi.mock('@/features/submissions/api/studentAttempts.api', () => ({ reportStudentViolation: vi.fn() }))
const report = vi.mocked(reportStudentViolation)
const saved: ViolationResponse = { violationCount: 1, counted: true, countedViolationId: 'v1', action: 'WARNING', sessionStatus: 'ACTIVE', submitReason: null, limit: null }
beforeEach(() => { report.mockReset(); sessionStorage.clear() })
afterEach(() => vi.useRealTimers())

it('warns before the response and allows dismissal without cancelling the save or reopening the popup', async () => {
  let resolve!: (value: ViolationResponse) => void
  report.mockImplementation(() => new Promise(done => { resolve = done }))
  const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u' }))
  let request!: Promise<void>
  act(() => { request = result.current.reportViolation('TAB_SWITCH', 'incident') })
  expect(result.current.warningIncidentId).not.toBeNull()
  expect(result.current.sendingCount).toBe(1)
  expect(result.current.violationCount).toBe(0)
  act(() => result.current.clearWarning())
  expect(result.current.isTerminalSession).toBe(false)
  await act(async () => { resolve(saved); await request })
  expect(result.current.violationCount).toBe(1)
  expect(result.current.pendingCount).toBe(0)
  expect(result.current.warningIncidentId).toBeNull()
})

it('automatically retries beyond three failures with the same request and stops after success', async () => {
  vi.useFakeTimers()
  report.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'))
    .mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(saved)
  const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u' }))
  await act(async () => { await result.current.reportViolation('TAB_SWITCH', 'i') })
  await act(async () => { await vi.advanceTimersByTimeAsync(16000) })
  expect(report).toHaveBeenCalledTimes(5)
  report.mock.calls.forEach(call => expect(call).toEqual(report.mock.calls[0]))
  expect(result.current.violationCount).toBe(1)
  expect(result.current.pendingCount).toBe(0)
  await act(async () => { await vi.advanceTimersByTimeAsync(60000) })
  expect(report).toHaveBeenCalledTimes(5)
})

it('retries immediately when the browser comes online', async () => {
  report.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(saved)
  const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u' }))
  await act(async () => { await result.current.reportViolation('TAB_SWITCH', 'i') })
  await act(async () => { window.dispatchEvent(new Event('online')) })
  expect(result.current.violationCount).toBe(1)
  expect(result.current.pendingCount).toBe(0)
})

it('retains malformed responses for retry without marking the attempt completed', async () => {
  report.mockResolvedValue({ violationCount: 999 } as ViolationResponse)
  const terminal = vi.fn()
  const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u', onTerminalSession: terminal }))
  await act(async () => { await result.current.reportViolation('TAB_SWITCH', 'i') })
  expect(result.current.isTerminalSession).toBe(false)
  expect(result.current.violationCount).toBe(0)
  expect(result.current.pendingCount).toBe(1)
  expect(result.current.reportError).not.toBeNull()
  expect(terminal).not.toHaveBeenCalled()
})
