import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AttemptViolationDetailModal } from '@/features/submissions/components/common/AttemptViolationDetailModal'
import { getTeacherAttemptViolations } from '@/features/submissions/api/teacherAntiCheat.api'

vi.mock('@/features/submissions/api/teacherAntiCheat.api', () => ({ getTeacherAttemptViolations: vi.fn() }))
const getHistory = vi.mocked(getTeacherAttemptViolations)
beforeEach(() => getHistory.mockReset())
const renderHistory = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
  <AttemptViolationDetailModal open onClose={vi.fn()} assignmentId="exam" attemptId="attempt" />
</QueryClientProvider>)

describe('teacher violation history', () => {
  it('does not manufacture TAB_SWITCH rows from a total count', () => {
    render(<AttemptViolationDetailModal open onClose={vi.fn()} violationCount={3} />)
    expect(screen.getByText('Số lần vi phạm: 3')).toBeInTheDocument()
    expect(screen.queryByText('Chuyển tab')).not.toBeInTheDocument()
    expect(getHistory).not.toHaveBeenCalled()
  })

  it('loads the next server page', async () => {
    getHistory.mockImplementation(async (_assignment, _attempt, page) => ({
      page, pageSize: 20, totalCount: 21,
      items: [{ id: `v${page}`, number: page === 1 ? 1 : 21, type: 'TAB_SWITCH', occurredAt: '2026-09-13T00:00:00Z', events: [] }],
    }))
    renderHistory()
    await waitFor(() => expect(getHistory).toHaveBeenCalledWith('exam', 'attempt', 1))
    fireEvent.click(await screen.findByTitle('2'))
    await waitFor(() => expect(getHistory).toHaveBeenCalledWith('exam', 'attempt', 2))
  })

  it('shows a load error and allows retry instead of showing fabricated history', async () => {
    getHistory.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ items: [], totalCount: 0, page: 1, pageSize: 20 })
    renderHistory()
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))
    await waitFor(() => expect(getHistory).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Tổng số lần vi phạm: 0')).toBeInTheDocument()
  })
})
