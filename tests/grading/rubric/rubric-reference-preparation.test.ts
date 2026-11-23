import { beforeEach, describe, expect, it, vi } from 'vitest'
import { attachRubricReference, getRubricReferencePreview, persistRubricTeacherReference, prepareRubricTeacherReference } from '@/features/grading/services/rubricTeacherReference'
import { teacherReferenceApi } from '@/features/grading/api/teacherReference.api'
import type { TeacherReferenceState } from '@/features/grading/types/teacherReference.types'

vi.mock('@/features/grading/api/teacherReference.api', () => ({ teacherReferenceApi: { get: vi.fn(), upload: vi.fn(), update: vi.fn(), extract: vi.fn(), approve: vi.fn() } }))
const context = { assignmentId: 'assignment', questionId: 'question' }
const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const attachment = { attachmentId: id, orderIndex: 0, kind: 'pdf' as const, source: { key: 'private-source' }, fileName: 'answer.pdf', contentType: 'application/pdf' }
const empty: TeacherReferenceState = { referenceVersion: 0, jobId: 'empty', text: '', attachments: [], status: 'empty', approvedSolution: null, extraction: null, extractionStartedAt: null }
const draft: TeacherReferenceState = { ...empty, referenceVersion: 1, jobId: 'job-1', attachments: [attachment], status: 'draft' }
const ready: TeacherReferenceState = { ...draft, status: 'ready', extraction: { schemaVersion: 1, ...context, referenceVersion: 1, jobId: 'job-1', status: 'ready', rawSolution: 'Combined real OCR', teacherReference: {}, processed: {} } }
const api = vi.mocked(teacherReferenceApi)
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:preview') }))
  api.get.mockResolvedValue(empty); api.upload.mockResolvedValue(draft); api.update.mockResolvedValue(draft)
  api.extract.mockResolvedValue(ready); api.approve.mockResolvedValue({ ...ready, status: 'approved', approvedSolution: 'Combined real OCR' })
})
describe('rubric generation prepares text and attached reference in the existing AI action', () => {
  it('retains backend attachments when the separate reference input has not been edited', async () => {
    api.get.mockResolvedValue({ ...ready, text: 'Answer', status: 'approved', approvedSolution: 'Saved OCR' })
    const result = await prepareRubricTeacherReference({ context, answer: 'Answer', retainExistingAttachments: true })
    expect(result.answer).toBe('Answer')
    expect(result.hasSources).toBe(true)
    expect(result.attachmentContent).toContain(`teacher-reference-${id}.pdf`)
    expect(result.rawSolution).toBe('Saved OCR')
    expect(api.update).not.toHaveBeenCalled()
  })
  it('supports text only without requiring an extra draft/OCR interaction', async () => {
    const result = await prepareRubricTeacherReference({ answer: 'Teacher solution $x=1$', feedback: 'Split steps' })
    expect(result).toEqual({ answer: 'Teacher solution $x=1$', feedback: 'Split steps', rawSolution: 'Teacher solution $x=1$' })
    expect(api.extract).not.toHaveBeenCalled()
  })
  it('uploads file-only answers and extracts/accepts actual content before generation', async () => {
    const file = new File(['pdf'], 'answer.pdf', { type: 'application/pdf' })
    const local = attachRubricReference(file)
    const result = await prepareRubricTeacherReference({ context, answer: `[answer](${local.filename})` })
    expect(api.upload).toHaveBeenCalledWith(context, 0, file)
    expect(api.extract).toHaveBeenCalledWith(context, 1)
    expect(api.approve).toHaveBeenCalledWith(context, 1, 'job-1', 'Combined real OCR')
    expect(result.answer).toBe(`[answer](teacher-reference-${id}.pdf)`)
    expect(result.rawSolution).toBe('Combined real OCR')
    expect(getRubricReferencePreview(`teacher-reference-${id}.pdf`)).toBe('blob:preview')
  })
  it('combines authored text with attachment sources, excluding links from solution text', async () => {
    const local = attachRubricReference(new File(['pdf'], 'answer.pdf'))
    await prepareRubricTeacherReference({ context, answer: `Teacher notes\n\n[answer](${local.filename})` })
    expect(api.update).toHaveBeenCalledWith(context, 1, 'Teacher notes', [id])
    expect(api.approve).toHaveBeenCalledWith(context, 1, 'job-1', 'Combined real OCR')
  })
  it('includes files attached to regeneration together with the answer and feedback text', async () => {
    const local = attachRubricReference(new File(['image'], 'answer.png', { type: 'image/png' }))
    const result = await prepareRubricTeacherReference({ context, answer: 'Existing solution', feedback: `Use this method\n\n![](${local.filename})` })
    expect(api.update).toHaveBeenCalledWith(context, 1, 'Existing solution', [id])
    expect(result.feedback).toBe('Use this method')
    expect(result.rawSolution).toBe('Combined real OCR')
  })
  it('reuses approved unchanged references and invalidates when a source is removed', async () => {
    const approved = { ...ready, text: 'Notes', status: 'approved' as const, approvedSolution: 'Saved OCR' }
    api.get.mockResolvedValue(approved)
    const answer = `Notes\n\n[answer](teacher-reference-${id}.pdf)`
    expect((await prepareRubricTeacherReference({ context, answer })).rawSolution).toBe('Saved OCR')
    expect(api.extract).not.toHaveBeenCalled()
    api.update.mockResolvedValue({ ...draft, text: 'Notes', attachments: [], referenceVersion: 2 })
    await prepareRubricTeacherReference({ context, answer: 'Notes' })
    expect(api.update).toHaveBeenCalledWith(context, 1, 'Notes', [])
    expect(api.extract).toHaveBeenCalledWith(context, 2)
  })
  it('stops on OCR failure and on partial output without confirming placeholder text', async () => {
    api.get.mockResolvedValue(draft)
    api.extract.mockRejectedValueOnce(new Error('OCR failure'))
    const args = { context, answer: `[answer](teacher-reference-${id}.pdf)` }
    await expect(prepareRubricTeacherReference(args)).rejects.toThrow('OCR failure')
    expect(api.approve).not.toHaveBeenCalled()
    api.extract.mockResolvedValue({ ...ready, status: 'reviewRequired', extraction: { ...ready.extraction!, status: 'reviewRequired', rawSolution: null } })
    await expect(prepareRubricTeacherReference(args)).rejects.toThrow(/chưa nhận diện đầy đủ/)
    expect(api.approve).not.toHaveBeenCalled()
  })
  it('does not confirm a late extraction after changing question scope', async () => {
    api.get.mockResolvedValue(draft)
    let active = true
    api.extract.mockImplementation(async () => { active = false; return ready })
    await expect(prepareRubricTeacherReference({ context, answer: `[answer](teacher-reference-${id}.pdf)`, isActive: () => active })).rejects.toThrow(/câu hỏi khác/)
    expect(api.approve).not.toHaveBeenCalled()
  })
  it('rejects unavailable old file links instead of treating links as OCR text', async () => {
    await expect(prepareRubricTeacherReference({ context, answer: '[old](local-lost.pdf)' })).rejects.toThrow(/đính kèm lại/)
    expect(api.extract).not.toHaveBeenCalled()
  })
})

describe('files attached inside the barem (method / step text) are persisted too', () => {
  it('uploads a step file, keeps the step text out of the reference text, and returns the marker rewrite without OCR', async () => {
    const local = attachRubricReference(new File(['image'], 'step.png', { type: 'image/png' }))
    const result = await persistRubricTeacherReference({ context, answer: 'Reference answer', extraContent: [`Step text

![](${local.filename})`] })
    expect(api.upload).toHaveBeenCalledTimes(1)
    expect(api.update).toHaveBeenCalledWith(context, 1, 'Reference answer', [id])
    expect(api.extract).not.toHaveBeenCalled()
    expect(api.approve).not.toHaveBeenCalled()
    expect(result.replacements?.get(local.filename)).toBe(`teacher-reference-${id}.png`)
    // The step file must not leak into the final-answer attachment list.
    expect(result.attachmentContent).toBe('')
  })
  it('reuses an already uploaded step file instead of uploading it a second time', async () => {
    const local = attachRubricReference(new File(['image'], 'again.png', { type: 'image/png' }))
    await persistRubricTeacherReference({ context, answer: '', extraContent: [`![](${local.filename})`] })
    api.get.mockResolvedValue(draft)
    await persistRubricTeacherReference({ context, answer: '', extraContent: [`![](${local.filename})`] })
    expect(api.upload).toHaveBeenCalledTimes(1)
  })
  it('keeps files already stored on the server when only step text references them', async () => {
    api.get.mockResolvedValue({ ...draft, attachments: [{ ...attachment, kind: 'image' as const, fileName: 'kept.png' }] })
    await persistRubricTeacherReference({ context, answer: '', extraContent: [`![](teacher-reference-${id}.png)`] })
    expect(api.upload).not.toHaveBeenCalled()
    expect(api.update).not.toHaveBeenCalled()
  })
})
