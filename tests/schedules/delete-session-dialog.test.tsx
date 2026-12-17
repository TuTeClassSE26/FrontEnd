import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DeleteSessionDialog } from '@/features/schedules/components/delete/DeleteSessionDialog'
import { schedulesApi } from '@/features/schedules/api/schedules.api'
import { apiClient } from '@/services/api/apiClient'
import type { DeleteSessionPreviewDto } from '@/features/schedules/types/schedule.types'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: { get: vi.fn(), delete: vi.fn() },
}))

const preview: DeleteSessionPreviewDto = {
  sessionId: 's-1',
  patternId: 'p-1',
  canDeleteSingle: true,
  singleBlockedReason: null,
  following: { deleteCount: 8, keptCount: 0 },
  all: { deleteCount: 12, keptCount: 3 },
}

function renderDialog(onConfirm = vi.fn()) {
  render(
    <DeleteSessionDialog
      open
      sessionId="s-1"
      patternId="p-1"
      startDateTime="2026-12-23T11:00:00Z"
      endDateTime="2026-12-23T12:30:00Z"
      onConfirm={onConfirm}
      onCancel={vi.fn()}
    />,
  )
  return onConfirm
}

describe('DeleteSessionDialog', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockReset()
    vi.mocked(apiClient.delete).mockReset()
  })

  it('shows the three scopes with counts and defaults to "Chỉ buổi này"', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: preview })
    renderDialog()

    expect(await screen.findByRole('radio', { name: /Chỉ buổi này/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /Buổi này và các buổi sau/ })).toHaveTextContent('Xóa 8 buổi từ 23/12')
    expect(screen.getByRole('radio', { name: /Tất cả các buổi/ })).toHaveTextContent('Xóa 12 buổi chưa diễn ra')
    expect(screen.getByRole('button', { name: /Xóa buổi học/ })).toBeEnabled()
    expect(apiClient.get).toHaveBeenCalledWith('/api/schedules/sessions/s-1/delete-preview')
  })

  it('updates the confirm text and kept note, then confirms with the chosen scope', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: preview })
    const onConfirm = renderDialog()

    fireEvent.click(await screen.findByRole('radio', { name: /Tất cả các buổi/ }))

    expect(screen.getByText('Giữ lại 3 buổi đã diễn ra, đã điểm danh hoặc có bài tập.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Xóa 12 buổi/ }))

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('All'))
  })

  it('disables scopes that cannot delete anything and picks the first allowed scope', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        ...preview,
        canDeleteSingle: false,
        singleBlockedReason: 'Buổi học đã có bài tập, không thể xóa.',
        following: { deleteCount: 0, keptCount: 1 },
      },
    })
    renderDialog()

    const single = await screen.findByRole('radio', { name: /Chỉ buổi này/ })
    expect(single).toBeDisabled()
    expect(single).toHaveTextContent('Buổi học đã có bài tập, không thể xóa.')
    expect(screen.getByRole('radio', { name: /Buổi này và các buổi sau/ })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /Tất cả các buổi/ })).toHaveAttribute('aria-checked', 'true')
  })

  it('hides the same-weekday scope when the pattern has a single weekday', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { ...preview, sameWeekday: null } })
    renderDialog()

    await screen.findByRole('radio', { name: /Chỉ buổi này/ })
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.queryByRole('radio', { name: /từ buổi này trở đi/ })).not.toBeInTheDocument()
  })

  it('shows the same-weekday scope after "Chỉ buổi này" and confirms with SameWeekdayFollowing', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { ...preview, sameWeekday: { deleteCount: 4, keptCount: 1 } },
    })
    const onConfirm = renderDialog()

    const option = await screen.findByRole('radio', { name: /Các buổi Thứ 4 từ buổi này trở đi/ })
    expect(option).toHaveTextContent('Xóa 4 buổi Thứ 4')
    expect(screen.getAllByRole('radio')[1]).toBe(option)

    fireEvent.click(option)
    expect(screen.getByText('Giữ lại 1 buổi đã diễn ra, đã điểm danh hoặc có bài tập.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Xóa 4 buổi/ }))

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('SameWeekdayFollowing'))
  })

  it('disables the same-weekday scope when nothing on that weekday can be deleted', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { ...preview, sameWeekday: { deleteCount: 0, keptCount: 2 } },
    })
    renderDialog()

    const option = await screen.findByRole('radio', { name: /Các buổi Thứ 4 từ buổi này trở đi/ })
    expect(option).toBeDisabled()
    expect(option).toHaveTextContent('Không có buổi nào có thể xóa')
  })
})

describe('schedulesApi.deleteSession', () => {
  beforeEach(() => {
    vi.mocked(apiClient.delete).mockReset()
    vi.mocked(apiClient.delete).mockResolvedValue({ data: { sessionId: 's-1', message: 'ok' } })
  })

  it('sends no scope for a single session', async () => {
    await schedulesApi.deleteSession('s-1')
    expect(apiClient.delete).toHaveBeenCalledWith('/api/schedules/sessions/s-1', undefined)
  })

  it('sends the scope as a query parameter for recurring deletes', async () => {
    await schedulesApi.deleteSession('s-1', 'Following')
    expect(apiClient.delete).toHaveBeenCalledWith('/api/schedules/sessions/s-1', { params: { scope: 'Following' } })
  })
})
