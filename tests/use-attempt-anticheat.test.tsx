import { renderHook, act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reportStudentViolation } from '@/features/submissions/api/studentAttempts.api'
import { useAttemptAntiCheat } from '@/features/submissions/hooks/student/useAttemptAntiCheat'

vi.mock('@/features/submissions/api/studentAttempts.api', () => ({
  reportStudentViolation: vi.fn(),
}))

const mockReport = vi.mocked(reportStudentViolation)

describe('useAttemptAntiCheat', () => {
  beforeEach(() => {
    mockReport.mockReset()
    sessionStorage.clear()
  })

  it('reports violation with unique envelope idempotencyKey and updates count', async () => {
    mockReport.mockResolvedValueOnce({
      violationCount: 1,
      limit: null,
      counted: true,
      countedViolationId: 'violation-1',
      action: 'WARNING',
      sessionStatus: 'ACTIVE',
      submitReason: null,
    })

    const { result } = renderHook(() =>
      useAttemptAntiCheat({ attemptId: 'att-1', userId: 'user-1', initialViolationCount: 0 }),
    )

    await act(async () => {
      await result.current.reportViolation('TAB_SWITCH', 'inc-1')
    })

    expect(mockReport).toHaveBeenCalledWith(
      'att-1',
      expect.objectContaining({ type: 'TAB_SWITCH', incidentId: 'inc-1' }),
      expect.any(String),
    )
    expect(result.current.violationCount).toBe(1)
    expect(result.current.warningIncidentId).toBe('violation-1')
  })

  it('triggers onTerminalSession callback when response returns AUTO_SUBMITTED', async () => {
    mockReport.mockResolvedValueOnce({
      violationCount: 2,
      limit: null,
      counted: true,
      countedViolationId: 'violation-1',
      action: 'AUTO_SUBMITTED',
      sessionStatus: 'AUTO_SUBMITTED',
      submitReason: 'ANTI_CHEAT_VIOLATION',
    })

    const onTerminal = vi.fn()
    const { result } = renderHook(() =>
      useAttemptAntiCheat({
        attemptId: 'att-1',
        userId: 'user-1',
        initialViolationCount: 1,
        onTerminalSession: onTerminal,
      }),
    )

    await act(async () => {
      await result.current.reportViolation('FULLSCREEN_EXIT', 'inc-2')
    })

    expect(result.current.isTerminalSession).toBe(true)
    expect(onTerminal).toHaveBeenCalledWith('AUTO_SUBMITTED', 'ANTI_CHEAT_VIOLATION')
  })
})
