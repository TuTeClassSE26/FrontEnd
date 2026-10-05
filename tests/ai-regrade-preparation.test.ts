import { beforeEach, describe, expect, it, vi } from 'vitest'
import { teacherGradingApi } from '@/features/grading/api/teacherGrading.api'

const client = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), post: vi.fn() }))
vi.mock('@/services/api/apiClient', () => ({ apiClient: client }))

describe('regrade replaces previous confirmation', () => {
  beforeEach(() => {
    client.get.mockReset().mockResolvedValue({ data: {
      questions: [{ questionId: 'essay-1', questionType: 'ESSAY' }, { questionId: 'mcq-1', questionType: 'MCQ' }],
      students: [{ attemptId: 'attempt-1', version: 'version-1', answers: [
        { questionId: 'essay-1', score: 8, comment: 'Bản sửa giáo viên', gradingStatus: 'TEACHER_CONFIRMED' },
        { questionId: 'mcq-1', score: 1, gradingStatus: 'TEACHER_CONFIRMED' },
      ] }],
    } })
    client.put.mockReset().mockResolvedValue({ data: {} })
    client.post.mockReset().mockResolvedValue({ data: { totalSubmissionsQueued: 1, totalEssayQuestionsQueued: 1 } })
  })

  it('reopens essay confirmation while retaining points and comments before queueing', async () => {
    await teacherGradingApi.batchGradeAi('assignment-1')
    expect(client.put).toHaveBeenCalledWith('/api/assignments/assignment-1/attempts/attempt-1/grades', {
      expectedVersion: 'version-1',
      questionGrades: [{ questionId: 'essay-1', score: 8, comment: 'Bản sửa giáo viên', gradingStatus: 'UNGRADED' }],
    })
    expect(client.put.mock.invocationCallOrder[0]).toBeLessThan(client.post.mock.invocationCallOrder[0])
    expect(client.post).toHaveBeenCalledWith('/api/teacher/grading/assignments/assignment-1/batch-grade-ai', undefined, { timeout: 120_000 })
  })

  it('does not queue a new batch after a version conflict', async () => {
    client.put.mockRejectedValue({ response: { status: 409 } })
    await expect(teacherGradingApi.batchGradeAi('assignment-1')).rejects.toMatchObject({ response: { status: 409 } })
    expect(client.post).not.toHaveBeenCalled()
    expect(client.put).toHaveBeenCalledTimes(1)
  })

  it('reopens only the targeted question for single-question grading', async () => {
    await teacherGradingApi.evaluateQuestionAi('attempt-1', 'essay-1', 'assignment-1')
    expect(client.put.mock.calls[0][1].questionGrades).toHaveLength(1)
    expect(client.post).toHaveBeenCalledWith('/api/teacher/grading/attempts/attempt-1/questions/essay-1/evaluate-ai', undefined, { timeout: 120_000 })
  })
})
