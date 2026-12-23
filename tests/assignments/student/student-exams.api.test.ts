import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { getStudentExams } from '@/features/assignments/api/studentAssignments.api'
import {
  deleteEssayAnswerFile,
  getStudentAttempt,
  getStudentAttemptResult,
  saveStudentAnswer,
  startStudentAttempt,
  submitStudentAttempt,
  uploadEssayAnswerFile,
} from '@/features/submissions/api/studentAttempts.api'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const get = vi.mocked(apiClient.get)
const post = vi.mocked(apiClient.post)
const put = vi.mocked(apiClient.put)
const del = vi.mocked(apiClient.delete)

describe('student exam API contract', () => {
  beforeEach(() => {
    get.mockReset()
    post.mockReset()
    put.mockReset()
    del.mockReset()
  })

  it('filters the exam list by stable class id', async () => {
    get.mockResolvedValueOnce({ data: [] })
    await getStudentExams('class-1')
    expect(get).toHaveBeenCalledWith('/api/student/exams', { params: { classId: 'class-1' } })
  })

  it('uses the backend attempt endpoints for start, load, save, submit and result', async () => {
    post.mockResolvedValue({ data: {} })
    get.mockResolvedValue({ data: {} })
    put.mockResolvedValue({ data: { message: 'saved' } })

    await startStudentAttempt('exam-1')
    await getStudentAttempt('attempt-1')
    await saveStudentAnswer('attempt-1', 'question-1', { selectedOptionId: 'option-1', answerText: null })
    await saveStudentAnswer('attempt-1', 'question-2', { selectedOptionId: null, answerText: 'Bài làm tự luận' })
    await submitStudentAttempt('attempt-1')
    await getStudentAttemptResult('attempt-1')

    expect(post).toHaveBeenNthCalledWith(1, '/api/student/exams/exam-1/attempts')
    expect(get).toHaveBeenNthCalledWith(1, '/api/student/attempts/attempt-1')
    expect(put).toHaveBeenCalledWith('/api/student/attempts/attempt-1/answers/question-1', { selectedOptionId: 'option-1', answerText: null })
    expect(put).toHaveBeenCalledWith('/api/student/attempts/attempt-1/answers/question-2', { selectedOptionId: null, answerText: 'Bài làm tự luận' })
    expect(post).toHaveBeenNthCalledWith(2, '/api/student/attempts/attempt-1/submit')
    expect(get).toHaveBeenNthCalledWith(2, '/api/student/attempts/attempt-1/result')
  })

  it('uploads essay files as multipart form data', async () => {
    post.mockResolvedValueOnce({ data: { attachmentId: 'file-1', fileName: 'a.pdf', originalName: 'a.pdf', contentType: 'application/pdf', sizeBytes: 3, url: 'https://signed/a.pdf' } })
    const file = new File(['pdf'], 'a.pdf', { type: 'application/pdf' })
    await uploadEssayAnswerFile('attempt-1', 'question-2', file)
    const [url, body, config] = post.mock.calls[0]
    expect(url).toBe('/api/student/attempts/attempt-1/answers/question-2/files')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBe(file)
    expect(config).toMatchObject({ timeout: 60_000 })
  })

  it('deletes essay answer files by attachment id', async () => {
    del.mockResolvedValueOnce({})
    await deleteEssayAnswerFile('attempt-1', 'question-2', 'file-1')
    expect(del).toHaveBeenCalledWith('/api/student/attempts/attempt-1/answers/question-2/files/file-1')
  })
})
