import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { getStudentExams, getStudentExamDetail } from '@/features/assignments/api/studentAssignments.api'
import { assignmentsApi } from '@/features/assignments/api/assignments.api'
vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn() } }))
const get = vi.mocked(apiClient.get)
beforeEach(() => { get.mockReset() })
describe('assignment lists use backend data only', () => {
  it('does not add a mock exam to an empty student or teacher list', async () => {
    get.mockResolvedValue({ data: [] })
    expect(await getStudentExams('class-1')).toEqual([])
    expect(get).toHaveBeenCalledWith('/api/student/exams', { params: { classId: 'class-1' } })
    expect(await assignmentsApi.getTeacherAssignments('class-1')).toEqual([])
  })
  it('preserves student exam IDs returned by the backend', async () => {
    const exams = [{ examId: '3c5aa257-981e-43b3-9d88-9f7d00492db8' }]
    get.mockResolvedValue({ data: exams })
    expect(await getStudentExams()).toEqual(exams)
  })
  it('propagates list and detail failures instead of returning fabricated exams', async () => {
    get.mockRejectedValue(new Error('404'))
    await expect(getStudentExams()).rejects.toThrow('404')
    await expect(assignmentsApi.getTeacherAssignments('class-1')).rejects.toThrow('404')
    await expect(getStudentExamDetail('mock-exam-anti-cheat')).rejects.toThrow('404')
  })
})
