import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { teacherClassesApi } from '@/features/classes/api/classes.api'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
  },
}))

const get = vi.mocked(apiClient.get)

describe('teacher classes API', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('requests all classes without a status query and maps the response', async () => {
    get.mockResolvedValueOnce({
      data: [{
        classId: 'class-1',
        className: 'Toán 9A',
        studentCount: 20,
        imageUrl: null,
        status: 'Active',
      }],
    })

    const result = await teacherClassesApi.getMine()

    expect(get).toHaveBeenCalledWith('/api/classes/mine', { params: undefined })
    expect(result).toEqual([{
      classId: 'class-1',
      className: 'Toán 9A',
      studentCount: 20,
      imageUrl: null,
      status: 'Active',
      tone: 'amber',
      pendingApprovalCount: 0,
      cancelReason: null,
    }])
  })

  it('passes a selected status to the endpoint', async () => {
    get.mockResolvedValueOnce({ data: [] })

    await teacherClassesApi.getMine('Completed')

    expect(get).toHaveBeenCalledWith('/api/classes/mine', {
      params: { status: 'Completed' },
    })
  })

  it('rejects malformed list responses', async () => {
    get.mockResolvedValueOnce({ data: { items: [] } })

    await expect(teacherClassesApi.getMine()).rejects.toThrow(
      'Phản hồi danh sách lớp không hợp lệ.',
    )
  })
})
