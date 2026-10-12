import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useTeacherReferencePreviews } from '@/features/grading/hooks/useTeacherReferencePreviews'
import { teacherReferenceApi } from '@/features/grading/api/teacherReference.api'

vi.mock('@/features/grading/api/teacherReference.api', () => ({ teacherReferenceApi: { preview: vi.fn() } }))
vi.mock('@/features/grading/services/rubricTeacherReference', () => ({ getRubricReferencePreview: () => undefined }))
afterEach(() => { vi.resetAllMocks() })
function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const marker = `teacher-reference-${id}.png`

it('restores a persisted marker after reload using the authorized preview API', async () => {
  vi.mocked(teacherReferenceApi.preview).mockResolvedValue({ attachmentId: id, fileName: 'answer.png', contentType: 'image/png', url: 'https://storage.test/signed', expiresAt: new Date(Date.now() + 900000).toISOString() })
  const { result } = renderHook(() => useTeacherReferencePreviews(`![](${marker})`), { wrapper })
  await waitFor(() => expect(result.current(marker)).toBe('https://storage.test/signed'))
  expect(teacherReferenceApi.preview).toHaveBeenCalledWith(id)
})

it('keeps missing and unauthorized files unresolved without requesting marker URLs', async () => {
  vi.mocked(teacherReferenceApi.preview).mockRejectedValue(new Error('Forbidden'))
  const { result } = renderHook(() => useTeacherReferencePreviews(`![](${marker})`), { wrapper })
  await waitFor(() => expect(teacherReferenceApi.preview).toHaveBeenCalledTimes(1))
  expect(result.current(marker)).toBeUndefined()
  expect(teacherReferenceApi.preview).toHaveBeenCalledTimes(1)
})

it('ignores a late preview response after switching to another source', async () => {
  let complete!: (value: Awaited<ReturnType<typeof teacherReferenceApi.preview>>) => void
  vi.mocked(teacherReferenceApi.preview).mockReturnValue(new Promise(resolve => { complete = resolve }))
  const { result, rerender } = renderHook(({ content }) => useTeacherReferencePreviews(content), { wrapper, initialProps: { content: marker } })
  rerender({ content: '' })
  await act(async () => { complete({ attachmentId: id, fileName: 'answer.png', contentType: 'image/png', url: 'https://storage.test/old', expiresAt: new Date().toISOString() }) })
  expect(result.current(marker)).toBeUndefined()
})
