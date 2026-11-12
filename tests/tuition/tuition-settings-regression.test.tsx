import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, expect, it, vi } from 'vitest'
import { useClassSettings } from '@/features/classes/hooks/useClassSettings'

const fixture = vi.hoisted(() => ({
  mutate: vi.fn(), preview: vi.fn(),
  data: {
    classId: 'class-1', className: 'Class A', imageUrl: null, gradeLevel: 'Grade9',
    description: '', feeType: 'PerSession', feeAmount: 100000, status: 'Active',
    settings: { requireStudentApproval: false, allowStudentLeave: true,
      allowFeedActivity: true, sessionDurationMinutes: 90, tuitionCycleSessions: 6,
      tuitionCycleMonths: 2, tuitionStartMonth: 3, tuitionPerSessionPricing: true,
      tuitionStartDate: '2026-10-18', tuitionEndDate: null },
  },
}))
vi.mock('@/features/tuition', () => ({ tuitionApi: { previewSettings: fixture.preview } }))
vi.mock('@/features/classes/hooks/useClassSettingsQueries', () => ({
  useClassSettingsQuery: () => ({ data: fixture.data, isLoading: false, isError: false }),
  useUpdateClassSettingsMutation: () => ({ mutateAsync: fixture.mutate, isPending: false }),
  useDeleteClassMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
vi.mock('@/features/classes/hooks/useInvitationFlow', () => ({ useInvitationFlow: () => ({}) }))
vi.mock('@/features/classes/hooks/useCreateClass', () => ({
  useCreateClassOptions: () => ({ data: { gradeLevels: [] } }),
  useUploadClassImage: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
beforeEach(() => { vi.clearAllMocks(); fixture.data.settings.tuitionPerSessionPricing = true })
function setup() {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return renderHook(() => useClassSettings('class-1'), {
    wrapper: ({ children }) => <QueryClientProvider client={cache}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>,
  })
}
it('preserves the saved six-session cycle when editing only the class name', async () => {
  const { result } = setup()
  await waitFor(() => expect(result.current.settings.tuitionCycleSessions).toBe(6))
  act(() => result.current.setClassName('Class B'))
  await act(async () => { await result.current.handleSubmit() })
  expect(fixture.mutate).toHaveBeenCalledWith(expect.objectContaining({ request: expect.objectContaining({
    settings: expect.objectContaining({ tuitionCycleSessions: 6, tuitionPerSessionPricing: true }),
  }) }))
  expect(fixture.preview).not.toHaveBeenCalled()
})
it('does not activate per-session pricing when saving other settings on a legacy class', async () => {
  fixture.data.settings.tuitionPerSessionPricing = false
  const { result } = setup()
  await waitFor(() => expect(result.current.settings.tuitionPerSessionPricing).toBe(false))
  act(() => result.current.setClassName('Class B'))
  await act(async () => { await result.current.handleSubmit() })
  expect(fixture.mutate).toHaveBeenCalledWith(expect.objectContaining({ request: expect.objectContaining({
    settings: expect.objectContaining({ tuitionCycleSessions: 6, tuitionCycleMonths: 2, tuitionStartMonth: 3, tuitionPerSessionPricing: false }),
  }) }))
  expect(fixture.preview).not.toHaveBeenCalled()
})

it('saves custom tuitionStartDate and tuitionEndDate when feeType is Monthly', async () => {
  fixture.data.feeType = 'Monthly'
  fixture.data.feeAmount = 200000
  const { result } = setup()
  await waitFor(() => expect(result.current.feeType).toBe('Monthly'))
  act(() => {
    result.current.setSettings((curr) => ({
      ...curr,
      tuitionStartDate: '2026-10-01',
      tuitionEndDate: '2026-10-31',
      tuitionStartMonth: 10,
      tuitionCycleMonths: 1,
    }))
  })
  await act(async () => {
    await result.current.handleSubmit()
  })
  expect(fixture.mutate).toHaveBeenCalledWith(
    expect.objectContaining({
      request: expect.objectContaining({
        feeType: 'Monthly',
        settings: expect.objectContaining({
          tuitionStartDate: '2026-10-01',
          tuitionEndDate: '2026-10-31',
          tuitionStartMonth: 10,
          tuitionCycleMonths: 1,
        }),
      }),
    })
  )
})

it('blocks submission if tuitionEndDate is before tuitionStartDate for Monthly feeType', async () => {
  fixture.data.feeType = 'Monthly'
  fixture.data.feeAmount = 200000
  const { result } = setup()
  await waitFor(() => expect(result.current.feeType).toBe('Monthly'))
  act(() => {
    result.current.setSettings((curr) => ({
      ...curr,
      tuitionStartDate: '2026-10-15',
      tuitionEndDate: '2026-10-10',
    }))
  })
  await act(async () => {
    await result.current.handleSubmit()
  })
  expect(fixture.mutate).not.toHaveBeenCalled()
  expect(result.current.fieldErrors.tuitionDates).toEqual([
    'Ngày kết thúc kỳ phải sau hoặc cùng ngày với ngày bắt đầu kỳ.',
  ])
})
