import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { assignmentImportApi } from '@/features/assignments/api/assignmentImport.api'
import { assignmentsApi } from '@/features/assignments/api/assignments.api'
import { assignmentPublicationApi } from '@/features/assignments/api/assignmentPublication.api'
import { stemVisualApi } from '@/features/assignments/api/stemVisual.api'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn() } }))
const get = vi.mocked(apiClient.get)
const post = vi.mocked(apiClient.post)
const put = vi.mocked(apiClient.put)
const patch = vi.mocked(apiClient.patch)

describe('teacher assignment APIs', () => {
  beforeEach(() => { get.mockReset(); post.mockReset(); put.mockReset(); patch.mockReset() })

  it('uploads the agreed multipart contract', async () => {
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'QUEUED' } })
    const file = new File(['exam'], 'exam.pdf', { type: 'application/pdf' })
    await assignmentImportApi.create({ file, examName: 'Kiểm tra', classId: 'class-1', subjectId: 'subject-1', gradeId: 'Grade9', sessionId: 'session-1', textbookSeriesId: 'series-1' })
    const [url, body] = post.mock.calls[0]
    expect(url).toBe('/api/exam-imports')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBe(file)
    expect((body as FormData).get('examName')).toBe('Kiểm tra')
    expect((body as FormData).get('classId')).toBeNull()
    expect((body as FormData).get('subjectId')).toBe('subject-1')
    expect((body as FormData).get('gradeId')).toBe('Grade9')
    expect((body as FormData).get('sessionId')).toBe('session-1')
    expect((body as FormData).get('textbookSeriesId')).toBe('series-1')
  })

  it('uses the API layer for list, question, verify and publication', async () => {
    get.mockResolvedValueOnce({ data: [] })
    patch.mockResolvedValueOnce({ data: { questionId: 'q-1', questionType: 'MCQ', content: 'Câu hỏi', score: 2, orderIndex: 1, explanation: null, choices: [{ optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1 }], reviewIssues: [] } })
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'VERIFIED', progress: 100, currentStage: 'Verified', previewAvailable: true, completedAt: null, error: null } })
    post.mockResolvedValueOnce({ data: { jobId: '11111111-1111-1111-1111-111111111111', examId: '22222222-2222-2222-2222-222222222222', examName: 'Kiểm tra', classId: '33333333-3333-3333-3333-333333333333', sessionId: '44444444-4444-4444-4444-444444444444', deadline: '2099-09-01T10:00:00Z', durationMinutes: null, questionCount: 1, totalScore: 2, status: 'Published', publishedAt: new Date().toISOString() } })
    await assignmentsApi.getTeacherAssignments('class/1')
    await assignmentsApi.updateQuestion('job-1', 'q-1', { questionType: 'MCQ', selectionMode: 'SINGLE', orderIndex: 1, content: 'Câu hỏi', score: 2, options: [{ optionId: 'a', label: 'A', content: '$x = 1$', isCorrect: true, orderIndex: 1 }], explanation: null })
    await assignmentPublicationApi.verify('job-1')
    get.mockResolvedValueOnce({ data: { reviewVersion: null, questions: [] } })
    const publishInput = { sessionId: 'session-1', deadline: '2099-09-01T10:00:00Z', durationMinutes: null }
    const published = await assignmentPublicationApi.publish('job-1', publishInput)
    expect(get).toHaveBeenCalledWith('/api/assignments', { params: { classId: 'class/1' } })
    expect(patch).toHaveBeenCalledWith('/api/exam-imports/job-1/questions/q-1', expect.objectContaining({ questionType: 'MCQ', orderIndex: 1 }))
    expect(patch.mock.calls[0][1]).toMatchObject({
      choices: [{ optionId: 'a', content: '$x = 1$', isCorrect: true, orderIndex: 1 }],
    })
    expect(post).toHaveBeenNthCalledWith(1, '/api/exam-imports/job-1/verify')
    expect(post).toHaveBeenNthCalledWith(2, '/api/exam-imports/job-1/publish', publishInput, { timeout: 60_000 })
    expect(published).toEqual({ assignmentId: '22222222-2222-2222-2222-222222222222', classId: '33333333-3333-3333-3333-333333333333', sessionId: '44444444-4444-4444-4444-444444444444', deadline: '2099-09-01T10:00:00Z', durationMinutes: null, status: 'PUBLISHED' })
  })

  it('loads server-backed Exam Import drafts for the selected class', async () => {
    get.mockResolvedValueOnce({ data: [{
      jobId: 'job-1',
      classId: 'class-1',
      sessionId: 'session-1',
      examName: 'Đề còn chờ xuất bản',
      status: 'ReviewRequired',
      createdAt: '2026-09-05T01:30:00Z',
      session: null,
    }] })

    const result = await assignmentImportApi.getTeacherDrafts('class-1')

    expect(get).toHaveBeenCalledWith('/api/exam-imports', { params: { classId: 'class-1' } })
    expect(result[0]).toMatchObject({ jobId: 'job-1', status: 'ReviewRequired' })
  })

  it('saves all question scores atomically and reopens a verified review', async () => {
    put.mockResolvedValueOnce({ data: { jobId: 'job-1', totalScore: 10, questions: [{ questionId: 'q-1', score: 4 }, { questionId: 'q-2', score: 6 }] } })
    post.mockResolvedValueOnce({ data: { jobId: 'job-1', status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'completed', previewAvailable: true, completedAt: null, error: null } })

    const scores = await assignmentImportApi.updateQuestionScores('job-1', { questions: [{ questionId: 'q-1', score: 4 }, { questionId: 'q-2', score: 6 }] })
    const reopened = await assignmentImportApi.reopenReview('job-1')

    expect(put).toHaveBeenCalledWith('/api/exam-imports/job-1/question-scores', { questions: [{ questionId: 'q-1', score: 4 }, { questionId: 'q-2', score: 6 }] })
    expect(scores.totalScore).toBe(10)
    expect(post).toHaveBeenCalledWith('/api/exam-imports/job-1/reopen-review')
    expect(reopened.status).toBe('REVIEW_REQUIRED')
  })

  it('posts a question AI edit snapshot and polls the edit status', async () => {
    post.mockResolvedValueOnce({ data: { editId: 'edit-1', status: 'queued' } })
    get.mockResolvedValueOnce({
      data: {
        editId: 'edit-1',
        jobId: 'job-1',
        questionId: 'q-1',
        status: 'completed',
        warning: null,
        errorMessage: null,
        proposedQuestion: { questionId: 'q-1', questionType: 'MCQ', content: 'Đề mới', score: 2, orderIndex: 1, explanation: null, choices: [], reviewIssues: [] },
      },
    })

    const accepted = await assignmentImportApi.requestQuestionAiEdit('job-1', 'q-1', {
      prompt: 'Rút gọn đề',
      content: 'Đề cũ',
      questionType: 'MCQ',
      explanation: null,
      choices: [{ optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1, label: 'A' }],
    })
    const polled = await assignmentImportApi.getQuestionAiEdit('job-1', 'edit-1')

    expect(post).toHaveBeenCalledWith('/api/exam-imports/job-1/questions/q-1/ai-edits', expect.objectContaining({
      prompt: 'Rút gọn đề',
      questionType: 'MCQ',
    }))
    expect(get).toHaveBeenCalledWith('/api/exam-imports/job-1/ai-edits/edit-1')
    expect(accepted).toEqual({ editId: 'edit-1', status: 'queued' })
    expect(polled.status).toBe('completed')
    expect(polled.proposedQuestion?.content).toBe('Đề mới')
  })

  it('sends a positive duration without changing the publication payload', async () => {
    post.mockResolvedValueOnce({ data: {
      jobId: '11111111-1111-1111-1111-111111111111',
      examId: '22222222-2222-2222-2222-222222222222',
      examName: 'Kiểm tra',
      classId: '33333333-3333-3333-3333-333333333333',
      sessionId: '44444444-4444-4444-4444-444444444444',
      deadline: '2099-09-01T10:00:00Z',
      durationMinutes: 60,
      questionCount: 1,
      totalScore: 2,
      status: 'Published',
      publishedAt: new Date().toISOString(),
    } })
    const input = {
      sessionId: '44444444-4444-4444-4444-444444444444',
      deadline: '2099-09-01T10:00:00Z',
      durationMinutes: 60,
    }

    get.mockResolvedValueOnce({ data: { reviewVersion: null, questions: [] } })
    await assignmentPublicationApi.publish('job-1', input)

    expect(post).toHaveBeenCalledWith('/api/exam-imports/job-1/publish', input, { timeout: 60_000 })
  })

  it('keeps multiple correct choices and sends ESSAY without choices', async () => {
    patch.mockResolvedValue({ data: { questionId: 'q-1', questionType: 'MCQ', content: 'Câu hỏi', score: 2, orderIndex: 1, explanation: null, choices: [], reviewIssues: [] } })
    await assignmentsApi.updateQuestion('job-1', 'q-1', {
      questionType: 'MCQ', selectionMode: 'MULTIPLE', orderIndex: 1, content: 'Chọn nhiều', score: 2, explanation: null,
      options: [{ optionId: 'a', content: 'A', isCorrect: true }, { optionId: 'b', content: 'B', isCorrect: true }],
    })
    await assignmentsApi.updateQuestion('job-1', 'q-2', {
      questionType: 'ESSAY', orderIndex: 2, content: 'Trình bày lời giải', score: 3, explanation: null, options: [],
    })
    expect(patch.mock.calls[0][1]).toMatchObject({ questionType: 'MCQ', choices: [{ isCorrect: true }, { isCorrect: true }] })
    expect(patch.mock.calls[1][1]).toMatchObject({ questionType: 'ESSAY', choices: [], explanation: null })
  })
})

 it('sends question edit preconditions and refreshes the committed visual revision', async () => {
   patch.mockResolvedValueOnce({ data: { questionId: 'q-1', questionType: 'ESSAY', content: 'Edited stem', score: 2, orderIndex: 1, explanation: null, choices: [], reviewIssues: [] } })
   get.mockResolvedValueOnce({ data: { questionId: 'q-1', questionVersion: 3, snapshotHash: 'new-hash', verificationStatus: 'unverified', candidates: [] } })
   const result = await assignmentsApi.updateQuestion('job-1', 'q-1', { questionType: 'ESSAY', orderIndex: 1, content: 'Edited stem', score: 2, options: [], expectedQuestionVersion: 2, expectedSnapshotHash: 'old-hash' })
   expect(patch.mock.lastCall?.[1]).toMatchObject({ expectedQuestionVersion: 2, expectedSnapshotHash: 'old-hash' })
   expect(get).toHaveBeenCalledWith('/api/exam-imports/job-1/questions/q-1/visuals')
   expect(result).toMatchObject({ questionVersion: 3, snapshotHash: 'new-hash' })
 })

 it('surfaces a missing visual review instead of treating it as an empty review', async () => {
   const error = { isAxiosError: true, response: { status: 404 } }
   get.mockRejectedValueOnce(error)
   await expect(stemVisualApi.review('job-1', 'q-1')).rejects.toBe(error)
 })
