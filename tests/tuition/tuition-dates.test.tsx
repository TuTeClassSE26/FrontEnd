import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { message } from 'antd'
import { beforeEach, expect, it, vi } from 'vitest'
import { tuitionApi } from '@/features/tuition/api/tuition.api'
import { useTuitionDates } from '@/features/tuition/hooks/useTuitionDates'
import type { TuitionDates } from '@/features/tuition/types/tuition.types'

// antd's static message renders into its own React root on a later tick and closes on a
// 3s timer; left real, it can fire after jsdom is torn down and fail CI as an unhandled error.
vi.mock('antd', () => ({ message: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/features/tuition/api/tuition.api', () => ({
  tuitionApi: { dates: vi.fn(), previewDates: vi.fn(), saveDates: vi.fn() },
}))
const student = { studentId: 'student-1', studentName: 'Student' }
const dates: TuitionDates = {
  startDate: '2026-10-02', endDate: null, cycleStartDate: '2026-10-03', minEndDate: '2026-10-03',
  cycleNumber: 2, editable: true, lockedReason: null,
}
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(tuitionApi.dates).mockResolvedValue(dates)
  vi.mocked(tuitionApi.previewDates).mockResolvedValue({ fingerprint: 'snapshot', invoices: [] })
  vi.mocked(tuitionApi.saveDates).mockResolvedValue({ fingerprint: 'snapshot', invoices: [] })
})
function setup() {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const close = vi.fn()
  const view = renderHook(() => useTuitionDates('class-1', student, close), {
    wrapper: ({ children }) => <QueryClientProvider client={cache}>{children}</QueryClientProvider>,
  })
  return { ...view, cache, close }
}
it('exposes the start of the current cycle and the earliest allowed last study date', async () => {
  const { result } = setup()
  await waitFor(() => expect(result.current.cycleStartDate).toBe('2026-10-03'))
  expect(result.current.cycleNumber).toBe(2)
  expect(result.current.minEndDate).toBe('2026-10-03')
  expect(result.current.startDate).toBe('2026-10-02')
  expect(result.current.editable).toBe(true)
})
it('previews automatically once the last study date and reason are set, and saves with the fingerprint', async () => {
  const { result, cache, close } = setup()
  const invalidate = vi.spyOn(cache, 'invalidateQueries')
  await waitFor(() => expect(result.current.cycleStartDate).toBe('2026-10-03'))
  act(() => { result.current.setEnd('2026-10-10'); result.current.setReason('Học sinh nghỉ học') })
  expect(result.current.canSave).toBe(false)
  await waitFor(() => expect(result.current.preview?.fingerprint).toBe('snapshot'))
  expect(tuitionApi.previewDates).toHaveBeenCalledWith('class-1', 'student-1',
    { startDate: '2026-10-02', endDate: '2026-10-10', reason: 'Học sinh nghỉ học' })
  expect(result.current.canSave).toBe(true)
  await act(async () => { await result.current.submit(true) })
  expect(tuitionApi.saveDates).toHaveBeenCalledWith('class-1', 'student-1', expect.objectContaining({ expectedFingerprint: 'snapshot', endDate: '2026-10-10' }))
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['tuition', 'class-1'] })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['tuition-dates', 'class-1', 'student-1'] })
  expect(close).toHaveBeenCalledOnce()
  expect(message.success).toHaveBeenCalledWith('Đã cập nhật ngày tính học phí.')
})
it('does not preview or save without a reason or without changing the last study date', async () => {
  const { result } = setup()
  await waitFor(() => expect(result.current.cycleStartDate).toBe('2026-10-03'))
  act(() => result.current.setReason('Học sinh nghỉ học'))
  await new Promise(resolve => setTimeout(resolve, 700))
  expect(tuitionApi.previewDates).not.toHaveBeenCalled()
  act(() => { result.current.setReason(''); result.current.setEnd('2026-10-10') })
  await new Promise(resolve => setTimeout(resolve, 700))
  expect(tuitionApi.previewDates).not.toHaveBeenCalled()
  await act(async () => { await result.current.submit(true) })
  expect(tuitionApi.saveDates).not.toHaveBeenCalled()
})
it('shows the server message when the date is rejected and keeps saving disabled', async () => {
  vi.mocked(tuitionApi.previewDates).mockRejectedValue({
    isAxiosError: true,
    response: { data: { detail: 'Ngày học cuối không được trước ngày bắt đầu kỳ hiện tại (03/10/2026).' } },
  })
  const { result } = setup()
  await waitFor(() => expect(result.current.cycleStartDate).toBe('2026-10-03'))
  act(() => { result.current.setEnd('2026-10-04'); result.current.setReason('Nghỉ học') })
  await waitFor(() => expect(result.current.error).toBeTruthy())
  expect(result.current.preview).toBeNull()
  expect(result.current.canSave).toBe(false)
})
it('does nothing for a class that is not billed per session', async () => {
  vi.mocked(tuitionApi.dates).mockResolvedValue({ ...dates, editable: false, lockedReason: 'Cần cấu hình học phí mỗi buổi.' })
  const { result } = setup()
  await waitFor(() => expect(result.current.lockedReason).toBe('Cần cấu hình học phí mỗi buổi.'))
  act(() => { result.current.setEnd('2026-10-10'); result.current.setReason('Nghỉ học') })
  await new Promise(resolve => setTimeout(resolve, 700))
  expect(tuitionApi.previewDates).not.toHaveBeenCalled()
  expect(result.current.canSave).toBe(false)
})
it('exposes a load error rather than presenting fake enrollment dates', async () => {
  vi.mocked(tuitionApi.dates).mockRejectedValue(new Error('Database unavailable'))
  const { result } = setup()
  await waitFor(() => expect(result.current.error).toBeTruthy())
  expect(result.current.startDate).toBe('')
  expect(result.current.busy).toBe(false)
})
