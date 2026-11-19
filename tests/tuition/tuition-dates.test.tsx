import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { message } from 'antd'
import { beforeEach, expect, it, vi } from 'vitest'
import { tuitionApi } from '@/features/tuition/api/tuition.api'
import { useTuitionDates } from '@/features/tuition/hooks/useTuitionDates'

// antd's static message renders into its own React root on a later tick and closes on a
// 3s timer; left real, it can fire after jsdom is torn down and fail CI as an unhandled error.
vi.mock('antd', () => ({ message: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/features/tuition/api/tuition.api', () => ({
  tuitionApi: { dates: vi.fn(), previewDates: vi.fn(), saveDates: vi.fn() },
}))
const student = { studentId: 'student-1', studentName: 'Student' }
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(tuitionApi.dates).mockResolvedValue({ startDate: '2026-10-03', endDate: null })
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
it('requires preview before saving and refreshes the billing and date caches', async () => {
  const { result, cache, close } = setup()
  const invalidate = vi.spyOn(cache, 'invalidateQueries')
  await waitFor(() => expect(result.current.startDate).toBe('2026-10-03'))
  await act(async () => { await result.current.submit(true) })
  expect(tuitionApi.saveDates).not.toHaveBeenCalled()
  act(() => result.current.setReason('Actual enrollment date'))
  await act(async () => { await result.current.submit(false) })
  await waitFor(() => expect(result.current.preview?.fingerprint).toBe('snapshot'))
  await act(async () => { await result.current.submit(true) })
  expect(tuitionApi.saveDates).toHaveBeenCalledWith('class-1', 'student-1', expect.objectContaining({ expectedFingerprint: 'snapshot' }))
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['tuition', 'class-1'] })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['tuition-dates', 'class-1', 'student-1'] })
  expect(close).toHaveBeenCalledOnce()
  expect(message.success).toHaveBeenCalledWith('Đã cập nhật ngày tính học phí.')
})
it('exposes a load error rather than presenting fake enrollment dates', async () => {
  vi.mocked(tuitionApi.dates).mockRejectedValue(new Error('Database unavailable'))
  const { result } = setup()
  await waitFor(() => expect(result.current.error).toBeTruthy())
  expect(result.current.startDate).toBe('')
  expect(result.current.busy).toBe(false)
})
