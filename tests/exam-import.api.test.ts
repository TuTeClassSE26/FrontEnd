import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { examImportsApi } from '@/features/assignments/api/examImports.api'
import { assignmentsApi } from '@/features/assignments/api/assignments.api'
import type { ExamImportJob, ReviewQuestion } from '@/features/assignments/types/examImport.types'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

const get = vi.mocked(apiClient.get)
const post = vi.mocked(apiClient.post)
const patch = vi.mocked(apiClient.patch)

describe('teacher exam import APIs', () => {
  beforeEach(() => {
    get.mockReset()
    post.mockReset()
    patch.mockReset()
  })

  it('uploads the agreed multipart contract', async () => {
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'QUEUED' } })
    const file = new File(['exam'], 'exam.pdf', { type: 'application/pdf' })

    await examImportsApi.create({ file, examName: 'Kiểm tra', classId: 'class-1', subjectId: 'subject-1', gradeLevel: 'Grade9' })

    expect(post).toHaveBeenCalledOnce()
    const [url, body] = post.mock.calls[0]
    expect(url).toBe('/api/exam-imports')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBe(file)
    expect((body as FormData).get('examName')).toBe('Kiểm tra')
    expect((body as FormData).get('classId')).toBe('class-1')
    expect((body as FormData).get('subjectId')).toBe('subject-1')
    expect((body as FormData).get('gradeLevel')).toBe('Grade9')
  })

  it('loads teacher assignments with classId as query params', async () => {
    get.mockResolvedValueOnce({ data: [] })
    await assignmentsApi.getTeacherAssignments('class/1')
    expect(get).toHaveBeenCalledWith('/api/assignments', { params: { classId: 'class/1' } })
  })

  it('patches one question and calls verify and publish endpoints', async () => {
    const question: ReviewQuestion = {
      questionId: 'q-1', type: 'ESSAY', content: 'Câu hỏi', score: 2, orderIndex: 1,
      options: [], answerGuide: 'Đáp án', source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } },
    }
    patch.mockResolvedValueOnce({ data: question })
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'VERIFIED', progress: 100, currentStage: 'COMPLETED', examName: 'Đề', classId: 'class-1' } satisfies ExamImportJob })
    post.mockResolvedValueOnce({ data: { assignmentId: 'assignment-1', status: 'PUBLISHED' } })

    await examImportsApi.updateQuestion('job-1', 'q-1', { type: 'ESSAY', content: 'Câu hỏi', score: 2, options: [], answerGuide: 'Đáp án' })
    await examImportsApi.verify('job-1')
    await examImportsApi.publish('job-1')

    expect(patch).toHaveBeenCalledWith('/api/exam-imports/job-1/questions/q-1', expect.objectContaining({ type: 'ESSAY' }))
    expect(post).toHaveBeenNthCalledWith(1, '/api/exam-imports/job-1/verify')
    expect(post).toHaveBeenNthCalledWith(2, '/api/exam-imports/job-1/publish')
  })
})

