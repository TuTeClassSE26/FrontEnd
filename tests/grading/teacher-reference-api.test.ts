import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import { teacherReferenceApi } from '@/features/grading/api/teacherReference.api'
import { assignmentImportApi } from '@/features/assignments/api/assignmentImport.api'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
const context = { assignmentId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', questionId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' }
const base = `/api/v1/assignments/${context.assignmentId}/questions/${context.questionId}/teacher-reference`
const empty = { referenceVersion: 0, jobId: '00000000-0000-0000-0000-000000000000', text: '', attachments: [], status: 'empty' }
beforeEach(() => { vi.resetAllMocks(); vi.mocked(apiClient.get).mockResolvedValue({ data: empty }); vi.mocked(apiClient.post).mockResolvedValue({ data: empty }); vi.mocked(apiClient.put).mockResolvedValue({ data: empty }) })
describe('teacher reference HTTP contract', () => {
  it('uploads durable sources scoped by question with multipart revision', async () => {
    const file = new File(['source'], 'answer.pdf', { type: 'application/pdf' })
    await teacherReferenceApi.upload(context, 4, file)
    const [url, body] = vi.mocked(apiClient.post).mock.calls[0]
    expect(url).toBe(`${base}/attachments`)
    expect((body as FormData).get('file')).toBe(file)
    expect((body as FormData).get('expectedVersion')).toBe('4')
  })
  it('sends revision, retained attachment order and explicit extraction approval', async () => {
    await teacherReferenceApi.get(context)
    await teacherReferenceApi.update(context, 3, 'Notes', ['b', 'a'])
    await teacherReferenceApi.extract(context, 4)
    await teacherReferenceApi.approve(context, 4, 'extraction-job', 'Reviewed text')
    expect(apiClient.get).toHaveBeenCalledWith(base)
    expect(apiClient.put).toHaveBeenCalledWith(base, { expectedVersion: 3, text: 'Notes', attachmentIds: ['b', 'a'] })
    expect(apiClient.post).toHaveBeenCalledWith(`${base}/extract`, { expectedVersion: 4 }, { timeout: 330_000 })
    expect(apiClient.post).toHaveBeenCalledWith(`${base}/approve`, { expectedVersion: 4, jobId: 'extraction-job', rawSolution: 'Reviewed text' })
  })
  it.each([401, 403, 404, 409, 503])('preserves HTTP %s without fallback or mutation retry', async status => {
    const error = { isAxiosError: true, response: { status } }
    vi.mocked(apiClient.post).mockRejectedValue(error)
    await expect(teacherReferenceApi.extract(context, 1)).rejects.toBe(error)
    expect(apiClient.post).toHaveBeenCalledTimes(1)
  })
  it('rejects malformed successful state and invalid files', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: {} })
    await expect(teacherReferenceApi.get(context)).rejects.toThrow(/không hợp lệ/)
    await expect(teacherReferenceApi.upload(context, 1, new File(['x'], 'answer.exe'))).rejects.toThrow(/5 MB/)
    await expect(teacherReferenceApi.upload(context, 1, new File([], 'answer.pdf'))).rejects.toThrow(/5 MB/)
    expect(apiClient.post).not.toHaveBeenCalled()
  })
  it('rejects obsolete extraction identity and ready output with no recognized text', async () => {
    const extraction = { schemaVersion: 1, ...context, jobId: 'job-2', referenceVersion: 2, status: 'ready', rawSolution: 'Actual OCR', teacherReference: {}, processed: {} }
    const state = { ...empty, referenceVersion: 2, jobId: 'job-2', status: 'ready', extraction }
    vi.mocked(apiClient.get).mockResolvedValue({ data: { ...state, extraction: { ...extraction, questionId: 'foreign-question' } } })
    await expect(teacherReferenceApi.get(context)).rejects.toThrow(/OCR/)
    vi.mocked(apiClient.get).mockResolvedValue({ data: { ...state, extraction: { ...extraction, rawSolution: '' } } })
    await expect(teacherReferenceApi.get(context)).rejects.toThrow(/OCR/)
    vi.mocked(apiClient.get).mockResolvedValue({ data: { ...state, status: 'approved', approvedSolution: '' } })
    await expect(teacherReferenceApi.get(context)).rejects.toThrow(/đã duyệt/)
  })
  it('obtains canonical identity from Save draft response and rejects missing mappings', async () => {
    const jobId = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
    const result = { jobId, assignmentId: context.assignmentId, questions: [{ sourceQuestionId: jobId, questionId: context.questionId }] }
    vi.mocked(apiClient.put).mockResolvedValue({ data: result })
    expect(await assignmentImportApi.saveReferenceDraft(jobId)).toBe(result)
    expect(apiClient.put).toHaveBeenCalledWith(`/api/exam-imports/${jobId}/draft`)
    vi.mocked(apiClient.put).mockResolvedValue({ data: { ...result, questions: [{ sourceQuestionId: jobId }] } })
    await expect(assignmentImportApi.saveReferenceDraft(jobId)).rejects.toThrow(/mapping/)
  })
})
