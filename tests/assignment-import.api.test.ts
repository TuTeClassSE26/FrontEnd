import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { assignmentImportApi } from '@/features/assignments/api/assignmentImport.api'
import { assignmentsApi } from '@/features/assignments/api/assignments.api'
import { assignmentPublicationApi } from '@/features/assignments/api/assignmentPublication.api'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))
const get = vi.mocked(apiClient.get)
const post = vi.mocked(apiClient.post)
const patch = vi.mocked(apiClient.patch)

describe('teacher assignment APIs', () => {
  beforeEach(() => { get.mockReset(); post.mockReset(); patch.mockReset() })

  it('uploads the agreed multipart contract', async () => {
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'QUEUED' } })
    const file = new File(['exam'], 'exam.pdf', { type: 'application/pdf' })
    await assignmentImportApi.create({ file, examName: 'Kiểm tra', classId: 'class-1', subjectId: 'subject-1', gradeLevel: 'Grade9' })
    const [url, body] = post.mock.calls[0]
    expect(url).toBe('/api/exam-imports')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBe(file)
    expect((body as FormData).get('examName')).toBe('Kiểm tra')
    expect((body as FormData).get('classId')).toBe('class-1')
    expect((body as FormData).get('subjectId')).toBe('subject-1')
    expect((body as FormData).get('gradeLevel')).toBe('Grade9')
  })

  it('uses the API layer for list, question, verify and publication', async () => {
    get.mockResolvedValueOnce({ data: [] })
    patch.mockResolvedValueOnce({ data: { questionId: 'q-1', type: 'ESSAY', content: 'Câu hỏi', score: 2, orderIndex: 1, options: [], source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } } } })
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'VERIFIED' } })
    post.mockResolvedValueOnce({ data: { assignmentId: 'a-1', status: 'PUBLISHED' } })
    await assignmentsApi.getTeacherAssignments('class/1')
    await assignmentsApi.updateQuestion('job-1', 'q-1', { type: 'ESSAY', selectionMode: null, content: 'Câu hỏi', score: 2, options: [], answerGuide: 'Đáp án' })
    await assignmentPublicationApi.verify('job-1')
    const publication = { classId: 'class-1', assignmentType: 'EXAM' as const, title: 'Kiểm tra Toán', description: null, sessionId: null, durationMinutes: 45, deadline: null, allowLateSubmission: false }
    await assignmentPublicationApi.publish('job-1', publication)
    expect(get).toHaveBeenCalledWith('/api/assignments', { params: { classId: 'class/1' } })
    expect(patch).toHaveBeenCalledWith('/api/exam-imports/job-1/questions/q-1', expect.objectContaining({ type: 'ESSAY', selectionMode: null }))
    expect(post).toHaveBeenNthCalledWith(1, '/api/exam-imports/job-1/verify')
    expect(post).toHaveBeenNthCalledWith(2, '/api/exam-imports/job-1/publish', publication)
  })
})
