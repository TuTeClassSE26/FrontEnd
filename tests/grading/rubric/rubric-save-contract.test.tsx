import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RubricEditor } from '@/features/grading/components/rubric/RubricEditor'
import { apiClient } from '@/services/api/apiClient'
import { getRubricApi } from '@/features/grading/api/essayGrading.api'
import { markRubricReconciled, withRubricSource } from '@/features/grading/services/rubricProvenance'
import type { Rubric } from '@/features/grading/types/essayGrading.types'

// Role queries over the whole editor are slow on a loaded CI runner: the 1s default is not enough for findBy/waitFor.
configure({ asyncUtilTimeout: 8000 })

vi.mock('@/features/grading/services/rubricTeacherReference', () => ({
  attachRubricReference: vi.fn(),
  getRubricReferencePreview: vi.fn(),
  hasLocalRubricReference: vi.fn(() => false),
  persistRubricTeacherReference: vi.fn(async ({ answer }: { answer: string }) => ({ answer, attachmentContent: '' })),
  prepareRubricTeacherReference: vi.fn(async ({ answer, feedback }: { answer: string; feedback?: string }) => ({ answer, feedback, rawSolution: answer || undefined })),
}))
vi.mock('@/services/api/apiClient', () => ({ apiClient: { post: vi.fn(), put: vi.fn(), get: vi.fn() } }))
vi.mock('@/features/assignments/components/teacher/editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) =>
    <textarea aria-label={label} value={value} onChange={event => onChange(event.target.value)} />,
}))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

const assignmentId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const existingId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
const generatedId = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
const canonicalId = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
const initial: Rubric = {
  rubricId: existingId, assignmentId, questionId: 'q1', isOfficial: false,
  steps: [{ stepNumber: 1, description: 'Original step', maxScore: 1.2345 }],
  finalAnswer: 'Original answer', coreConcept: 'Concept', strategySteps: ['Strategy'],
  commonPitfalls: ['Pitfall'], sessionInfo: { subject: 'Math' }, totalScore: 1.2345,
}
const post = vi.mocked(apiClient.post)
const put = vi.mocked(apiClient.put)
const get = vi.mocked(apiClient.get)


function Harness({ rubric = initial }: { rubric?: Rubric }) {
  const [value, setValue] = useState(rubric)
  return <RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={1.2345} initialRubric={value} onRubricChange={setValue} />
}
function confirmCalls() { return post.mock.calls.filter(([url]) => String(url).includes('confirm-and-regrade')) }
function createCalls() { return post.mock.calls.filter(([url]) => url === '/api/v1/rubrics') }

beforeEach(() => {
  post.mockReset(); put.mockReset(); get.mockReset()
  get.mockResolvedValue({ status: 200, data: initial })
  put.mockResolvedValue({ data: initial })
  post.mockImplementation(async (url, payload) => {
    if (String(url).includes('generate-rubric')) return { data: { ...initial, rubricId: generatedId, finalAnswer: 'Generated answer' } }
    if (url === '/api/v1/rubrics') return { data: { ...payload as object, RubricId: canonicalId.toUpperCase() } }
    return { data: { rubricId: existingId, isOfficial: true, regradeTriggered: false } }
  })
})

describe('rubric HTTP and editor contract', () => {
  it('in autosave mode has no lock button and clears the rubric but keeps the final answer', async () => {
    const onRubricChange = vi.fn()
    render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={1.2345} initialRubric={initial} onRubricChange={onRubricChange} autosave />)
    expect(screen.queryByRole('button', { name: /Chốt/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(?:delete )?Xóa barem$/ })).not.toBeInTheDocument()
    // Deleting the last remaining step removes the method, i.e. clears the whole barem.
    for (let guard = 0; guard < 10 && screen.queryAllByTitle('Xóa bước').length > 0; guard++) {
      fireEvent.click(screen.getAllByTitle('Xóa bước')[0])
    }
    await waitFor(() => expect(onRubricChange).toHaveBeenCalled())
    const next = onRubricChange.mock.calls.at(-1)?.[0]
    expect(next.steps).toHaveLength(0)
    expect(next.methods ?? []).toHaveLength(0)
    expect(next.finalAnswer).toBe('Original answer')
    expect(await screen.findByRole('button', { name: /Tạo barem bằng AI$/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tạo lại bằng AI/ })).not.toBeInTheDocument()
  })
  it('uses the mapped assignment/question for single regeneration and retains its existing rubric save target', async () => {
    const context = { assignmentId, questionId: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee' }
    const jobId = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
    get.mockImplementation(async (url) => String(url).endsWith('/teacher-reference') ? { data: {
      referenceVersion: 2, jobId, text: 'Teacher reference', attachments: [], status: 'approved', approvedSolution: 'Reviewed teacher solution',
      extraction: { schemaVersion: 1, ...context, jobId, referenceVersion: 2, status: 'ready', rawSolution: 'OCR solution', teacherReference: {}, processed: {} },
    } } : { data: initial, status: 200 })
    render(<RubricEditor assignmentId={assignmentId} questionId="q1" teacherReferenceContext={context}
      questionContent="Question" maxScore={1.2345} initialRubric={initial} />)
    await waitFor(() => expect(screen.getByRole('button', { name: /^(?:star |loading )?Tạo lại bằng AI$/ })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: /^(?:star |loading )?Tạo lại bằng AI$/ }))
    fireEvent.click(await screen.findByRole('button', { name: /^(?:star |loading )?Tạo lại Barem$/ }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/essay_grading/generate-rubric', expect.objectContaining({
      ...context, currentRubric: expect.objectContaining({ rubricId: existingId }),
    }), expect.anything()))
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(put).toHaveBeenCalledWith(`/api/v1/rubrics/${existingId}`, expect.anything()))
  })
  it('uses PUT on the first edit of initial backend data, preserving decimal scores and metadata', async () => {
    render(<Harness />)
    fireEvent.change(screen.getByLabelText('Bước giải 1'), { target: { value: 'Edited step' } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(confirmCalls()).toHaveLength(1))
    expect(createCalls()).toHaveLength(0)
    expect(put).toHaveBeenCalledWith(`/api/v1/rubrics/${existingId}`, expect.objectContaining({
      rubricId: existingId, isOfficial: false, sessionInfo: initial.sessionInfo,
      steps: [expect.objectContaining({ description: 'Edited step', maxScore: 1.2345 })],
      coreConcept: 'Concept', strategySteps: ['Strategy'], commonPitfalls: ['Pitfall'],
    }))
  })

  it('creates a generated draft with null ID and updates the returned canonical ID on the next edit', async () => {
    const generated = withRubricSource({ ...initial, rubricId: generatedId }, 'generated')
    render(<Harness rubric={generated} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(confirmCalls()).toHaveLength(1))
    expect(createCalls()[0][1]).toEqual(expect.objectContaining({ rubricId: null, isOfficial: false }))
    expect(confirmCalls()[0][0]).toBe(`/api/v1/rubrics/${canonicalId}/confirm-and-regrade`)
    // Confirm refetch returns the same canonical backend entity.
    get.mockResolvedValue({ status: 200, data: { ...initial, rubricId: canonicalId, isOfficial: true } })
    await waitFor(() => expect(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ })).not.toBeDisabled())
    fireEvent.change(screen.getByLabelText('Bước giải 1'), { target: { value: 'Next edit' } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    // The first refetch fixture may be nonofficial; either path must target the saved canonical ID.
    const modalChoice = screen.queryByRole('button', { name: /^(?:check-circle |star |loading )?Chỉ áp dụng bài sau$/ })
    if (modalChoice) fireEvent.click(modalChoice)
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls.at(-1)?.[0]).toBe(`/api/v1/rubrics/${canonicalId}`)
    expect(createCalls()).toHaveLength(1)
  })

  it('uploads locally attached solution files before saving, without running OCR or AI', async () => {
    const reference = await import('@/features/grading/services/rubricTeacherReference')
    vi.mocked(reference.persistRubricTeacherReference).mockClear()
    // The file is local until the upload ran; afterwards the marker has been swapped for a server link.
    vi.mocked(reference.hasLocalRubricReference).mockImplementation(
      () => vi.mocked(reference.persistRubricTeacherReference).mock.calls.length === 0)
    try {
      render(<Harness />)
      fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
      await waitFor(() => expect(put).toHaveBeenCalled())
      await waitFor(() => expect(reference.persistRubricTeacherReference).toHaveBeenCalled())
      expect(reference.prepareRubricTeacherReference).not.toHaveBeenCalled()
    } finally {
      vi.mocked(reference.hasLocalRubricReference).mockReset()
      vi.mocked(reference.hasLocalRubricReference).mockReturnValue(false)
    }
  })

  it('regenerates a saved rubric without replacing its persisted target ID', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Tạo lại Barem$/ }))
    await waitFor(() => expect(screen.getByLabelText('Đáp án chuẩn')).toHaveValue('Generated answer'))
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(put).toHaveBeenCalled())
    expect(put.mock.calls[0][0]).toBe(`/api/v1/rubrics/${existingId}`)
    expect(createCalls()).toHaveLength(0)
  })

  it.each([400, 403, 409, 503])('keeps edited content and the modal retryable on save %s', async status => {
    put.mockRejectedValue({ response: { status } })
    render(<Harness rubric={{ ...initial, isOfficial: true }} />)
    fireEvent.change(screen.getByLabelText('Bước giải 1'), { target: { value: 'Unsaved edit' } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    fireEvent.click(await screen.findByRole('button', { name: /^(?:check-circle |star |loading )?Chấm lại cả lớp$/ }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    expect(screen.getByLabelText('Bước giải 1')).toHaveValue('Unsaved edit')
    expect(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chấm lại cả lớp$/ })).toBeInTheDocument()
    expect(confirmCalls()).toHaveLength(0)
  })

  it('retries only confirmation with the saved canonical ID and original regrade choice', async () => {
    put.mockResolvedValue({ data: { ...initial, RubricId: canonicalId.toUpperCase(), rubricId: undefined } })
    post.mockRejectedValueOnce({ response: { status: 503 } }).mockResolvedValue({ data: { isOfficial: true, regradeTriggered: false } })
    get.mockImplementation(async url => String(url).includes('/grading') ? { data: { assignmentId, students: [] } } : { status: 200, data: { ...initial, rubricId: canonicalId } })
    render(<Harness rubric={{ ...initial, isOfficial: true }} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    fireEvent.click(await screen.findByRole('button', { name: /^(?:check-circle |star |loading )?Chấm lại cả lớp$/ }))
    fireEvent.click(await screen.findByRole('button', { name: /^(?:check-circle |star |loading )?Thử chốt lại$/ }))
    await waitFor(() => expect(confirmCalls()).toHaveLength(2))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    expect(createCalls()).toHaveLength(0)
    for (const [url, payload] of confirmCalls()) {
      expect(url).toBe(`/api/v1/rubrics/${canonicalId}/confirm-and-regrade`)
      expect(payload).toEqual({ applyRegrade: true })
    }
  })

  it('ignores a slow save after switching questions and blocks duplicate saves', async () => {
    let resolve!: (value: any) => void
    put.mockImplementation(() => new Promise(done => { resolve = done }))
    const onRubricChange = vi.fn()
    const view = render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="First" maxScore={1.2345} initialRubric={initial} onRubricChange={onRubricChange} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    view.rerender(<RubricEditor assignmentId={assignmentId} questionId="q2" questionContent="Second" maxScore={1.2345} initialRubric={{ ...initial, questionId: 'q2', finalAnswer: 'Second answer' }} onRubricChange={onRubricChange} />)
    await act(async () => { resolve({ data: initial }) })
    expect(onRubricChange).not.toHaveBeenCalled()
    expect(confirmCalls()).toHaveLength(0)
    expect(screen.getByLabelText('Đáp án chuẩn')).toHaveValue('Second answer')
  })

  it('does not replay confirmation after an ambiguous failure when the server is already official', async () => {
    post.mockRejectedValue({ response: { status: 500 } })
    get.mockImplementation(async url => String(url).includes('/grading')
      ? { data: { assignmentId, students: [] } }
      : { status: 200, data: { ...initial, isOfficial: true } })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Thử chốt lại/ }))
    await waitFor(() => expect(screen.queryByRole('button', { name: /Thử chốt lại/ })).not.toBeInTheDocument())
    expect(confirmCalls()).toHaveLength(1)
    expect(put).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith(`/api/assignments/${assignmentId}/grading`)
  })

  it('blocks confirmation retry while reconciliation is unavailable', async () => {
    post.mockRejectedValue({ response: { status: 500 } })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    const retry=await screen.findByRole('button', { name: /Thử chốt lại/ })
    get.mockRejectedValue({ response: { status: 503 } })
    fireEvent.click(retry)
    await waitFor(() => expect(retry).toBeEnabled())
    expect(confirmCalls()).toHaveLength(1)
    expect(put).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Bước giải 1')).toHaveValue('Original step')
  })

  it('reconciles a create conflict without discarding local edits or automatically writing', async () => {
    const generated=withRubricSource({ ...initial, rubricId: generatedId }, 'generated')
    post.mockRejectedValue({ response: { status: 409 } })
    render(<Harness rubric={generated} />)
    fireEvent.change(screen.getByLabelText('Bước giải 1'), { target: { value: 'Local conflict edit' } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Giữ bản chỉnh sửa' }))
    expect(screen.getByLabelText('Bước giải 1')).toHaveValue('Local conflict edit')
    expect(put).not.toHaveBeenCalled()
    expect(confirmCalls()).toHaveLength(0)
    post.mockResolvedValue({ data: { isOfficial: true, regradeTriggered: false } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(put).toHaveBeenCalledWith(`/api/v1/rubrics/${existingId}`, expect.objectContaining({
      steps: [expect.objectContaining({ description: 'Local conflict edit' })],
    })))
    expect(createCalls()).toHaveLength(1)
  })

  it('keeps the local conflict edit when loading the server version fails', async () => {
    post.mockRejectedValue({ response: { status: 409 } })
    render(<Harness rubric={withRubricSource({ ...initial, rubricId: generatedId }, 'generated')} />)
    fireEvent.change(screen.getByLabelText('Bước giải 1'), { target: { value: 'Keep after failed reload' } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    const load=await screen.findByRole('button', { name: 'Tải bản máy chủ' })
    get.mockRejectedValue({ response: { status: 503 } })
    fireEvent.click(load)
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(screen.getByLabelText('Bước giải 1')).toHaveValue('Keep after failed reload')
    expect(screen.getByRole('button', { name: 'Giữ bản chỉnh sửa' })).toBeInTheDocument()
    expect(put).not.toHaveBeenCalled()
  })

  it('deleting the only method removes all of its steps; deleting its last step removes the method', async () => {
    const rubric = { ...initial, methods: [{ methodName: 'Method text', isPrimary: true, steps: initial.steps }] }
    const onRubricChange = vi.fn()
    render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={1.2345} initialRubric={rubric} onRubricChange={onRubricChange} autosave />)
    fireEvent.click(screen.getByRole('button', { name: 'Xóa phương pháp giải' }))
    await waitFor(() => expect(onRubricChange.mock.calls.at(-1)?.[0].methods ?? []).toHaveLength(0))
    expect(onRubricChange.mock.calls.at(-1)?.[0].steps).toHaveLength(0)
  })

  it('distinguishes rubric GET absence from authorization and transient errors', async () => {
    get.mockResolvedValueOnce({ status: 404, data: { message: 'Not found' } })
    await expect(getRubricApi(assignmentId, 'q1')).resolves.toBeNull()
    for (const status of [403, 503]) {
      const error = { response: { status } }
      get.mockRejectedValueOnce(error)
      await expect(getRubricApi(assignmentId, 'q1')).rejects.toBe(error)
    }
  })

  it('preserves local edits when a same-length backend rubric changes', async () => {
    const view = render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={initial} />)
    fireEvent.change(screen.getByLabelText('Bước giải 1'), { target: { value: 'Local step' } })
    view.rerender(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={{ ...initial, steps: [{ ...initial.steps[0], description: 'Backend step' }] }} />)
    expect(screen.getByLabelText('Bước giải 1')).toHaveValue('Local step')
    expect(screen.getByText('Có Barem mới từ máy chủ. Các chỉnh sửa của bạn được giữ lại.')).toBeInTheDocument()
    const accepted = { ...initial, steps: [{ ...initial.steps[0], description: 'Accepted backend step' }] }
    markRubricReconciled(accepted)
    view.rerender(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={accepted} />)
    expect(screen.getByLabelText('Bước giải 1')).toHaveValue('Accepted backend step')
  })

  it('keeps reference files separate and displays the backend final answer after generation', async () => {
    const onRubricChange = vi.fn()
    put.mockImplementation(async (_url, payload) => ({ data: payload }))
    render(<RubricEditor assignmentId={assignmentId} questionId="separate-reference-question" questionContent="Question" maxScore={2} initialRubric={{ ...initial, finalAnswerSource: 'TEACHER' }} onRubricChange={onRubricChange} />)
    expect(screen.queryByLabelText('Lời giải tham chiếu')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Đáp án chuẩn'), { target: { value: 'Teacher notes\n\n![Reference](teacher-reference-local-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png)' } })
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại Barem$/ }))
    await waitFor(() => expect(onRubricChange.mock.calls.at(-1)?.[0].finalAnswer).toBe('Generated answer'))
    expect(onRubricChange.mock.calls.at(-1)?.[0].finalAnswer).toBe('Generated answer')
  })

  it('autosaves a generated draft rubric for a persisted assignment without confirming it', async () => {
    put.mockImplementation(async (_url, payload) => ({ data: payload }))
    render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={1.2345} initialRubric={initial} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại Barem$/ }))
    await waitFor(() => expect(put).toHaveBeenCalledWith(expect.stringContaining('/api/v1/rubrics/'), expect.objectContaining({ finalAnswer: 'Generated answer', isOfficial: false })))
    expect(post).not.toHaveBeenCalledWith(expect.stringContaining('confirm'), expect.anything())
  })

  it('does not autosave a generated draft whose steps do not add up to the question score', async () => {
    put.mockImplementation(async (_url, payload) => ({ data: payload }))
    render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={initial} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại Barem$/ }))
    await waitFor(() => expect(screen.getByLabelText('Đáp án chuẩn')).toHaveValue('Generated answer'))
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(put).not.toHaveBeenCalled()
  })

  it('keeps one spinner and locks the editor throughout reference preparation and generation', async () => {
    let resolveContext!: (value: { assignmentId: string; questionId: string }) => void
    const prepareContext = vi.fn(() => new Promise<{ assignmentId: string; questionId: string }>(done => { resolveContext = done }))
    const onStartEdit = vi.fn()
    const view = render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={initial} onStartEdit={onStartEdit} prepareTeacherReferenceContext={prepareContext} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại Barem$/ }))
    await waitFor(() => expect(prepareContext).toHaveBeenCalled())
    expect(view.container.querySelector('.rubric-editor-container')).toHaveAttribute('inert')
    await waitFor(() => expect(view.container.querySelectorAll('.ant-spin-spinning')).toHaveLength(1))
    expect(onStartEdit).not.toHaveBeenCalled()
    expect(post).not.toHaveBeenCalled()
    await act(async () => { resolveContext({ assignmentId, questionId: canonicalId }) })
    await waitFor(() => expect(view.container.querySelector('.rubric-editor-container')).not.toHaveAttribute('inert'))
    expect(post).toHaveBeenCalled()
  })

  it('ignores a generate response after switching scope', async () => {
    let resolve!: (value: any) => void
    post.mockImplementation(() => new Promise(done => { resolve = done }))
    const onRubricChange = vi.fn()
    const view = render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={initial} onRubricChange={onRubricChange} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại Barem$/ }))
    await waitFor(() => expect(post).toHaveBeenCalled())
    view.rerender(<RubricEditor assignmentId={assignmentId} questionId="q2" questionContent="Other question" maxScore={2} initialRubric={{ ...initial, questionId: 'q2', finalAnswer: 'Other answer' }} onRubricChange={onRubricChange} />)
    await act(async () => { resolve({ data: { ...initial, rubricId: generatedId, finalAnswer: 'Stale generated answer' } }) })
    expect(onRubricChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Đáp án chuẩn')).toHaveValue('Other answer')
  })

  it('generates at once outside authoring, and only after the reminder while authoring', async () => {
    const view = render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="Question" maxScore={2} initialRubric={initial} confirmGeneration="Câu 2" />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại bằng AI$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo lại Barem$/ }))
    expect(await screen.findByText('Barem sẽ được tạo theo đáp án chuẩn')).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /^(?:star )?Tạo barem$/ }))
    await waitFor(() => expect(post).toHaveBeenCalled())
    view.unmount()
  })
})
