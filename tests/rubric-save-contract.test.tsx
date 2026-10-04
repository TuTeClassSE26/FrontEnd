import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RubricEditor } from '@/features/grading/components/rubric/RubricEditor'
import { apiClient } from '@/services/api/apiClient'
import { getRubricApi } from '@/features/grading/api/essayGrading.api'
import { markRubricReconciled, withRubricSource } from '@/features/grading/services/rubricProvenance'
import type { Rubric } from '@/features/grading/types/essayGrading.types'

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
    const view = render(<RubricEditor assignmentId={assignmentId} questionId="q1" questionContent="First" maxScore={2} initialRubric={initial} onRubricChange={onRubricChange} />)
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    fireEvent.click(screen.getByRole('button', { name: /^(?:check-circle |star |loading )?Chốt$/ }))
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1))
    view.rerender(<RubricEditor assignmentId={assignmentId} questionId="q2" questionContent="Second" maxScore={2} initialRubric={{ ...initial, questionId: 'q2', finalAnswer: 'Second answer' }} onRubricChange={onRubricChange} />)
    await act(async () => { resolve({ data: initial }) })
    expect(onRubricChange).not.toHaveBeenCalled()
    expect(confirmCalls()).toHaveLength(0)
    expect(screen.getByLabelText('Đáp án chuẩn')).toHaveValue('Second answer')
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
})
