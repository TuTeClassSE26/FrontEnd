import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { getStudentOverview } from '@/features/enrollments/api/studentOverview.api'
import { getClassMembers, joinClass, previewJoinClass } from '@/features/enrollments/api/membership.api'
import { getStudentTodos, normalizeStudentTodo } from '@/features/enrollments/api/studentTodos.api'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

const get = vi.mocked(apiClient.get)
const post = vi.mocked(apiClient.post)

describe('student enrollment APIs', () => {
  beforeEach(() => {
    get.mockReset()
    post.mockReset()
  })

  it('requests overview with the selected class and propagates backend errors', async () => {
    get.mockResolvedValueOnce({ data: { classes: [], overview: null } })
    await getStudentOverview('class-1')
    expect(get).toHaveBeenCalledWith('/api/classes/student-overview', { params: { classId: 'class-1' } })

    get.mockRejectedValueOnce(new Error('backend unavailable'))
    await expect(getStudentOverview()).rejects.toThrow('backend unavailable')
  })

  it('uses the join preview and join contracts', async () => {
    post.mockResolvedValueOnce({ data: { classId: 'class-1', status: 'Available' } })
    await previewJoinClass(' CODE ')
    expect(post).toHaveBeenLastCalledWith('/api/classes/join/preview', { invitation: 'CODE' })

    post.mockResolvedValueOnce({ data: { classId: 'class-1', enrollmentStatus: 'Pending' } })
    await joinClass('CODE')
    expect(post).toHaveBeenLastCalledWith('/api/classes/join', { invitation: 'CODE' })
  })

  it('requests members without unrelated grade calls', async () => {
    get.mockResolvedValueOnce({ data: { classId: 'class/1', students: [] } })
    await getClassMembers('class/1')
    expect(get).toHaveBeenCalledOnce()
    expect(get).toHaveBeenCalledWith('/api/classes/class%2F1/members')
  })

  it('validates todo list responses instead of fabricating data', async () => {
    get.mockResolvedValueOnce({ data: {} })
    await expect(getStudentTodos('class-1')).rejects.toThrow('danh sách việc cần làm')
    expect(() => normalizeStudentTodo({ todoId: '1' })).toThrow('isCompleted')
  })
})
