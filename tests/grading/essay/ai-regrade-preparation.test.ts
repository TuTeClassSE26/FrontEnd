import { beforeEach, describe, expect, it, vi } from 'vitest'
import { teacherGradingApi } from '@/features/grading/api/teacherGrading.api'
const client = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn() }))
vi.mock('@/services/api/apiClient', () => ({ apiClient: client }))
describe('AI grading preserves teacher confirmation', () => {
  beforeEach(() => { client.get.mockReset(); client.put.mockReset(); client.post.mockReset().mockResolvedValue({ data: {} }) })
  it.each(['single', 'attempt', 'batch'])('does not reopen confirmed grades for %s grading', async mode => {
    if(mode==='single') await teacherGradingApi.evaluateQuestionAi('attempt-1', 'essay-1', 'assignment-1')
    else if(mode==='attempt') await teacherGradingApi.evaluateAttemptAi('attempt-1', 'assignment-1')
    else await teacherGradingApi.batchGradeAi('assignment-1')
    expect(client.put).not.toHaveBeenCalled()
    expect(client.get).not.toHaveBeenCalled()
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post.mock.calls[0][1]).toBeUndefined()
  })
  it('preserves existing decisions when AI queueing fails', async () => {
    const error={ response: { status: 503 } }
    client.post.mockRejectedValue(error)
    await expect(teacherGradingApi.batchGradeAi('assignment-1')).rejects.toBe(error)
    expect(client.put).not.toHaveBeenCalled()
  })
})
