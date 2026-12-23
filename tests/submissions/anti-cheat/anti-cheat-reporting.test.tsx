import { act, renderHook, render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { useAttemptAntiCheat } from '@/features/submissions/hooks/student/useAttemptAntiCheat'
import { reportStudentViolation } from '@/features/submissions/api/studentAttempts.api'
import { TeacherAntiCheatReportScreen } from '@/features/submissions/components/teacher/anti-cheat/TeacherAntiCheatReportScreen'
import type { ViolationResponse } from '@/features/submissions/types/antiCheat.types'
vi.mock('@/features/submissions/api/studentAttempts.api', () => ({ reportStudentViolation: vi.fn() }))
const report = vi.mocked(reportStudentViolation)
const response = (count: number, id: string, counted = true): ViolationResponse => ({
  violationCount: count, limit: null, action: 'WARNING', sessionStatus: 'ACTIVE', submitReason: null, counted, countedViolationId: id,
})
describe('report-only anti-cheat', () => {
  it('never sends clipboard copy/paste reports', async () => {
    const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u' }))
    await act(async () => {
      await result.current.reportViolation('COPY_ATTEMPT', 'copy')
      await result.current.reportViolation('PASTE_ATTEMPT', 'paste')
    })
    expect(report).not.toHaveBeenCalled()
    expect(result.current.violationCount).toBe(0)
  })
  beforeEach(() => { report.mockReset(); sessionStorage.clear() })
  afterEach(() => vi.useRealTimers())
  it('queues three independent warnings without finalizing, ignores duplicate and replay', async () => {
    const onTerminal = vi.fn()
    report.mockResolvedValueOnce(response(1, 'v1')).mockResolvedValueOnce(response(1, 'v1', false))
      .mockResolvedValueOnce(response(2, 'v2')).mockResolvedValueOnce(response(3, 'v3')).mockResolvedValueOnce(response(1, 'v1'))
    const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u', onTerminalSession: onTerminal }))
    for (const [type, incident] of [['WINDOW_BLUR', 'a'], ['TAB_SWITCH', 'a'], ['TAB_SWITCH', 'b'], ['FULLSCREEN_EXIT', 'c'], ['WINDOW_BLUR', 'a']] as const)
      await act(async () => { await result.current.reportViolation(type, incident) })
    expect(result.current.violationCount).toBe(3)
    expect(result.current.warningIncidentId).toBe('v1')
    act(() => result.current.clearWarning())
    expect(result.current.warningIncidentId).toBe('v2')
    act(() => result.current.clearWarning())
    expect(result.current.warningIncidentId).toBe('v3')
    act(() => result.current.clearWarning())
    expect(result.current.warningIncidentId).toBeNull()
    expect(result.current.isTerminalSession).toBe(false)
    expect(onTerminal).not.toHaveBeenCalled()
  })
  it('retries the exact envelope, and cleans up retry timers on unmount', async () => {
    vi.useFakeTimers()
    report.mockRejectedValue(new Error('offline'))
    const { result, unmount } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u' }))
    await act(async () => { await result.current.reportViolation('TAB_SWITCH', 'i') })
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(report).toHaveBeenCalledTimes(2)
    expect(report.mock.calls[1]).toEqual(report.mock.calls[0])
    expect(result.current.violationCount).toBe(0)
    unmount()
    await vi.advanceTimersByTimeAsync(10000)
    expect(report).toHaveBeenCalledTimes(2)
  })
  it('does not retry an idempotency conflict or manufacture a count', async () => {
    vi.useFakeTimers()
    report.mockRejectedValue(new AxiosError('conflict', '409', undefined, undefined,
      { status: 409, data: { code: 'IDEMPOTENCY_KEY_REUSED' }, statusText: 'Conflict', headers: {}, config: {} as never }))
    const { result } = renderHook(() => useAttemptAntiCheat({ attemptId: 'a', userId: 'u' }))
    await act(async () => { await result.current.reportViolation('TAB_SWITCH', 'i') })
    await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
    expect(report).toHaveBeenCalledTimes(1)
    expect(result.current.violationCount).toBe(0)
    expect(result.current.reportError).not.toBeNull()
  })
  it('shows the teacher total and type breakdown, with a history action', () => {
    const onSelect = vi.fn()
    const row = { attemptId: 'a', studentId: 's', studentName: 'Student A', violationCount: 3, status: 'InProgress',
      startedAt: '2026-09-13T00:00:00Z', submittedAt: null, lastViolationAt: null,
      countsByType: [{ type: 'TAB_SWITCH' as const, count: 2 }, { type: 'FULLSCREEN_EXIT' as const, count: 1 }] }
    render(<TeacherAntiCheatReportScreen data={{ items: [row], totalCount: 1, page: 1, pageSize: 20 }}
      loading={false} error={null} page={1} onPage={vi.fn()} onRefresh={vi.fn()} selected={null} onSelect={onSelect}
      historyLoading={false} historyError={null} historyPage={1} onHistoryPage={vi.fn()} />)
    expect(screen.getByText('Chuyển tab: 2 · Thoát toàn màn hình: 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xem chi tiết' }))
    expect(onSelect).toHaveBeenCalledWith(row)
  })
})
