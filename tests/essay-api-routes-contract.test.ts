import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateRubricApi, generateRubricsBatchApi, evaluateSingleQuestionApi, startBatchGradeJobApi, getBatchJobStatusApi, ocrStudentAnswerApi } from '@/features/grading/api/essayGrading.api'
const client=vi.hoisted(() => ({ post: vi.fn(), get: vi.fn() }))
vi.mock('@/services/api/apiClient', () => ({ apiClient: client }))
describe('essay API public route contract', () => {
  beforeEach(() => { client.post.mockReset(); client.get.mockReset() })
  it.each([
    () => generateRubricApi({ questionContent: 'Question' }),
    () => generateRubricsBatchApi({ assignmentId: 'assignment' }),
    () => evaluateSingleQuestionApi({ questionContent: 'Question' }),
    () => startBatchGradeJobApi('assignment'),
    () => ocrStudentAnswerApi({ imageUrl: 'https://example.com/image.png' }),
  ])('preserves 404 without replaying the request to another route', async call => {
    const error={ response: { status: 404 } }
    client.post.mockRejectedValue(error)
    await expect(call()).rejects.toBe(error)
    expect(client.post).toHaveBeenCalledTimes(1)
  })
  it('preserves a lost polling job without falling back to a different tracker', async () => {
    const error={ response: { status: 404 } }
    client.get.mockRejectedValue(error)
    await expect(getBatchJobStatusApi('job', 'assignment')).rejects.toBe(error)
    expect(client.get).toHaveBeenCalledTimes(1)
  })
  it('uses the documented Teacher OCR route directly', async () => {
    client.post.mockResolvedValue({ data: { extractedText: 'Actual OCR' } })
    await ocrStudentAnswerApi({ imageUrl: 'https://example.com/image.png' })
    expect(client.post).toHaveBeenCalledWith('/api/v1/content_processing/ocr-student-answer', expect.anything(), expect.anything())
  })
})
