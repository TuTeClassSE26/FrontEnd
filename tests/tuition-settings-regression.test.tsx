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
    settings: { requireStudentApproval: false, allowStudentLeave: true, allowStudentViewGrades: true,
      allowFeedActivity: true, sessionDurationMinutes: 90, tuitionCycleSessions: 6,
      tuitionCycleMonths: 2, tuitionStartMonth: 3, tuitionPerSessionPricing: true },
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
