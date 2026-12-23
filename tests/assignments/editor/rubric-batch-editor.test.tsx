import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignmentEditorScreen } from '@/features/assignments/components/teacher/editor/AssignmentEditorScreen'
import { isBatchRubricCompleted, isBatchRubricPending, markBatchRubricPending, setBatchRubricJobId } from '@/features/assignments/utils/batchRubricStore'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'

const mocks = vi.hoisted(() => ({
  generate: vi.fn(), updateDraft: vi.fn(), saveAll: vi.fn(), queued: vi.fn(),
  listener: null as ((payload: any) => void) | null,
  hubStarted: null as (() => void) | null,
  singleGenerating: null as ((generating: boolean) => void) | null,
  prepareReference: undefined as (() => Promise<{ assignmentId: string; questionId: string }>) | undefined,
  prepareTeacher: vi.fn(),
}))
vi.mock('@/features/grading/rubric.contract', async (importOriginal) => ({ ...await importOriginal<typeof import('@/features/grading/rubric.contract')>(), useGenerateRubricsBatch: () => ({ mutateAsync: mocks.generate }) }))
vi.mock('@/features/grading/services/rubricTeacherReference', () => ({ prepareRubricTeacherReference: mocks.prepareTeacher, hasLocalRubricReference: () => false, persistRubricTeacherReference: mocks.prepareTeacher }))
vi.mock('@/services/realtime/appHubConnection', () => ({
  subscribeAppHubStarted: (listener: () => void) => { mocks.hubStarted = listener; return () => { mocks.hubStarted = null } },
  subscribeRubricBatchCompleted: (listener: (payload: any) => void) => { mocks.listener = listener; return () => { mocks.listener = null } },
}))
vi.mock('@/features/assignments/components/teacher/editor/QuestionEditor', () => ({ QuestionEditor: () => <div>Question editor</div> }))
vi.mock('@/features/assignments/components/teacher/editor/StudentQuestionPreview', () => ({ StudentQuestionPreview: ({ onRubricGeneratingChange, prepareTeacherReferenceContext }: any) => { mocks.singleGenerating = onRubricGeneratingChange; mocks.prepareReference = prepareTeacherReferenceContext; return <div>Student preview</div> } }))
vi.mock('@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts', () => ({
  useAssignmentQuestionDrafts: ({ questions }: any) => ({
    drafts: questions, records: Object.fromEntries(questions.map((q: any) => [q.questionId, { draft: q, dirty: false, saving: false }])),
    backendConflicts: {}, updateDraft: mocks.updateDraft, updateScore: vi.fn(), saveAll: mocks.saveAll,
    flushQuestion: vi.fn(async () => true), markRubricGenerationQueued: mocks.queued,
  }),
}))

const review = {
  job: { jobId: 'import-id', examName: 'Exam', status: 'REVIEW_REQUIRED' },
  className: 'Class', subjectName: 'Math', originalFileName: 'exam.pdf', previewPdfUrl: null,
  questions: [{ questionId: 'q', type: 'ESSAY', content: 'Question', score: 10, orderIndex: 1, options: [], explanation: '', rubric: null }],
} as unknown as AssignmentReview
function editor(onRefreshReview: () => Promise<unknown>) {
  return <AssignmentEditorScreen jobId="import-id" review={review} onRefreshReview={onRefreshReview} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />
}
beforeEach(() => {
  mocks.generate.mockReset().mockResolvedValue({ batchJobId: 'batch-id', status: 'QUEUED' })
  mocks.saveAll.mockReset().mockResolvedValue({ success: true })
  mocks.updateDraft.mockReset(); mocks.queued.mockReset()
  mocks.prepareTeacher.mockReset().mockImplementation(async ({ answer }: { answer: string }) => ({ answer, rawSolution: answer }))
})

// Step 1 picks the questions, step 2 is the reminder to check question and answer.
async function startBatch() {
  fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục/ }))
  fireEvent.click(await screen.findByRole('button', { name: /^(?:star )?Tạo barem$/ }))
}

describe('rubric batch editor HTTP/realtime contract', () => {
  it('resolves canonical context automatically without adding draft/OCR buttons', async () => {
    const saveDraft = vi.fn(async () => ({ jobId: 'import-id', assignmentId: 'canonical-assignment', status: 'draft', savedAt: '',
      questions: [{ sourceQuestionId: 'q', questionId: 'canonical-question', orderIndex: 1, contentVersion: 1 }] }))
    render(<AssignmentEditorScreen jobId="import-id" review={review} onSaveReferenceDraft={saveDraft}
      onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /Lưu draft.*OCR|Đồng bộ draft.*OCR/ })).not.toBeInTheDocument()
    expect(await mocks.prepareReference!()).toEqual({ assignmentId: 'canonical-assignment', questionId: 'canonical-question' })
    expect(mocks.saveAll.mock.invocationCallOrder[0]).toBeLessThan(saveDraft.mock.invocationCallOrder[0])
  })
  it('prepares each selected reference automatically before queueing import batch', async () => {
    const saveDraft = vi.fn(async () => ({ jobId: 'import-id', assignmentId: 'canonical-assignment', status: 'draft', savedAt: '',
      questions: [{ sourceQuestionId: 'q', questionId: 'canonical-question', orderIndex: 1, contentVersion: 1 }] }))
    render(<AssignmentEditorScreen jobId="import-id" review={review} onSaveReferenceDraft={saveDraft}
      onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Tạo Barem AI/ }))
    await startBatch()
    await waitFor(() => expect(mocks.generate).toHaveBeenCalledWith({ jobId: 'import-id', assignmentId: null, questionIds: ['q'] }))
    expect(mocks.prepareTeacher).toHaveBeenCalledWith(expect.objectContaining({ context: { assignmentId: 'canonical-assignment', questionId: 'canonical-question' } }))
    expect(mocks.prepareTeacher.mock.invocationCallOrder[0]).toBeLessThan(mocks.generate.mock.invocationCallOrder[0])
  })
  it('counts checkpoint and alternative-method rubrics as already created', () => {
    const normalizedReview = { ...review, questions: [
      { ...review.questions[0], rubric: { checkpoints: [{ description: 'Step', max_score: 1 }] } },
      { ...review.questions[0], questionId: 'q2', rubric: { alternative_methods: [{ checkpoints: [{ description: 'Method step', max_score: 1 }] }] } },
      { ...review.questions[0], questionId: 'q3', rubric: null },
    ] } as unknown as AssignmentReview
    render(<AssignmentEditorScreen jobId="count-import" review={normalizedReview} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Đã tạo 2\/3 Barem/ }))
    expect(screen.getByText('Câu chưa có barem (1)')).toBeInTheDocument()
  })

  it('keeps the originating question mounted while navigating during single generation', () => {
    const multiReview = { ...review, questions: [review.questions[0], { ...review.questions[0], questionId: 'q2', orderIndex: 2 }] }
    render(<AssignmentEditorScreen jobId="navigation-import" review={multiReview} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    const original = screen.getByText('Student preview')
    const complete = mocks.singleGenerating!
    act(() => complete(true))
    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }))
    expect(original.isConnected).toBe(true)
    expect(original.closest('.assignment-question-workspace')).toHaveAttribute('hidden')
    expect(screen.getAllByText('Student preview')).toHaveLength(2)
    act(() => complete(false))
    expect(original.isConnected).toBe(false)
    expect(screen.getAllByText('Student preview')).toHaveLength(1)
  })

  it('locks and unlocks an essay card when its single rubric generator reports activity', () => {
    render(editor(vi.fn(async () => undefined)))
    act(() => { mocks.singleGenerating?.(true) })
    expect(screen.getByText('Student preview').closest('[inert]')).not.toBeNull()
    expect(screen.getByRole('button', { name: /Tạo Barem AI/ })).toBeDisabled()
    act(() => { mocks.singleGenerating?.(false) })
    expect(screen.getByText('Student preview').closest('[inert]')).toBeNull()
    expect(screen.getByRole('button', { name: /Tạo Barem AI/ })).toBeEnabled()
  })
  it.each(['missing', 'all'])('selects the correct question IDs for batch mode %s', async mode => {
    const base = review.questions[0]
    const mixed = { ...review, questions: [base,
      { ...base, questionId: 'manual', explanation: 'Teacher answer', rubric: { rubricId: 'local', isOfficial: false, totalScore: 10, steps: [], finalAnswer: 'Teacher answer' } },
      { ...base, questionId: 'existing', rubric: { rubricId: 'existing', isOfficial: false, totalScore: 10, steps: [{ stepNumber: 1, description: 'Existing step', maxScore: 10 }] } },
    ] }
    render(<AssignmentEditorScreen jobId="import-id" review={mixed} onRefreshReview={vi.fn(async () => undefined)} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Đã tạo 1\/3 Barem/ }))
    if (mode === 'all') fireEvent.click(await screen.findByRole('radio', { name: /Tạo lại tất cả/ }))
    await startBatch()
    await waitFor(() => expect(mocks.generate).toHaveBeenCalledWith({ jobId: 'import-id', assignmentId: null, questionIds: mode === 'all' ? ['q', 'manual', 'existing'] : ['q', 'manual'] }))
  })
  it('reminds which questions have an answer before sending the batch, and can go back', async () => {
    const question = { ...review.questions[0], explanation: 'Stored answer' }
    const two = { ...review, questions: [question, { ...question, questionId: 'other', explanation: '' }] }
    render(<AssignmentEditorScreen jobId="import-id" review={two} onRefreshReview={vi.fn(async () => undefined)} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Tạo Barem AI/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục/ }))
    expect(await screen.findByText(/Có đáp án chuẩn:/)).toBeInTheDocument()
    expect(screen.getByText(/Chưa có đáp án chuẩn:/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Quay lại$/ }))
    expect(await screen.findByRole('button', { name: /Tiếp tục/ })).toBeInTheDocument()
    expect(mocks.generate).not.toHaveBeenCalled()
  })

  it('lists nothing when no selected question has an answer in its box', async () => {
    // The explanation is not shown in the answer box once the question has a rubric.
    const question = { ...review.questions[0], explanation: 'Hidden explanation', rubric: { rubricId: 'r', isOfficial: false, totalScore: 10, steps: [], finalAnswer: '' } }
    const two = { ...review, questions: [question, { ...question, questionId: 'other' }] }
    render(<AssignmentEditorScreen jobId="import-id" review={two} onRefreshReview={vi.fn(async () => undefined)} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Tạo Barem AI/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục/ }))
    expect(await screen.findByText('Các câu này chưa có đáp án chuẩn')).toBeInTheDocument()
    expect(screen.queryByText(/ó đáp án chuẩn:/)).not.toBeInTheDocument()
  })

  it('freezes the essay card during batch generation and unlocks after reconciliation', async () => {
    markBatchRubricPending('import-id')
    const refresh = vi.fn(async () => undefined)
    render(editor(refresh))
    expect(screen.getByText('Student preview').closest('[inert]')).not.toBeNull()
    act(() => { mocks.listener?.({ jobId: 'import-id', status: 'COMPLETED' }) })
    await waitFor(() => expect(screen.getByText('Student preview').closest('[inert]')).toBeNull())
  })

  it('keeps a multiple choice card interactive while an essay batch is pending', () => {
    markBatchRubricPending('import-id')
    const mcqReview = { ...review, questions: [{ ...review.questions[0], type: 'MULTIPLE_CHOICE' as const }] }
    render(<AssignmentEditorScreen jobId="import-id" review={mcqReview} onRefreshReview={vi.fn(async () => undefined)} onDirtyChange={vi.fn()} onSave={vi.fn()} onRegisterSaveAll={vi.fn()} />)
    expect(screen.getByText('Student preview').closest('[inert]')).toBeNull()
  })
  it('uses import scope and reconciles via refetch without copying raw event rubrics', async () => {
    let finish!: () => void
    const refresh = vi.fn(() => new Promise<void>(resolve => { finish = resolve }))
    render(editor(refresh))
    fireEvent.click(screen.getByRole('button', { name: /Tạo Barem AI \(1\)$/ }))
    await startBatch()
    await waitFor(() => expect(mocks.generate).toHaveBeenCalledTimes(1))
    expect(mocks.generate).toHaveBeenCalledWith({ jobId: 'import-id', assignmentId: null, questionIds: ['q'] })
    act(() => { mocks.listener?.({ jobId: ' IMPORT-ID ', batchJobId: 'BATCH-ID', status: 'COMPLETED', rubrics: [{ questionId: 'q', steps: [{ description: 'Untrusted raw step' }] }] }) })
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Đang đồng bộ Barem...')).toBeInTheDocument()
    expect(mocks.updateDraft).not.toHaveBeenCalled()
    expect(isBatchRubricPending('import-id')).toBe(true)
    await act(async () => { finish() })
    expect(isBatchRubricPending('import-id')).toBe(false)
    expect(isBatchRubricCompleted('import-id')).toBe(true)
  })

  it('does not clear a newer operation when an earlier reconciliation resolves', async () => {
    markBatchRubricPending('import-id'); setBatchRubricJobId('import-id', 'old-job')
    let finish!: () => void
    const refresh = vi.fn(() => new Promise<void>(resolve => { finish = resolve }))
    render(editor(refresh))
    act(() => { mocks.listener?.({ jobId: 'import-id', batchJobId: 'old-job', status: 'COMPLETED' }) })
    act(() => { markBatchRubricPending('import-id'); setBatchRubricJobId('import-id', 'new-job') })
    await act(async () => { finish() })
    expect(isBatchRubricPending('import-id')).toBe(true)
    expect(isBatchRubricCompleted('import-id')).toBe(false)
  })

  it('keeps content and avoids a direct generate loop after a rejected batch request', async () => {
    mocks.generate.mockRejectedValue({ response: { status: 403 } })
    render(editor(vi.fn(async () => undefined)))
    fireEvent.click(screen.getByRole('button', { name: /Tạo Barem AI \(1\)$/ }))
    await startBatch()
    await waitFor(() => expect(mocks.generate).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(isBatchRubricPending('import-id')).toBe(false))
    expect(mocks.updateDraft).not.toHaveBeenCalled()
    expect(isBatchRubricCompleted('import-id')).toBe(false)
  })

  it('offers refetch retry without completing the operation when synchronization fails', async () => {
    markBatchRubricPending('import-id'); setBatchRubricJobId('import-id', 'batch-id')
    const refresh = vi.fn().mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValue(undefined)
    render(editor(refresh))
    act(() => { mocks.listener?.({ jobId: 'import-id', batchJobId: 'batch-id', status: 'COMPLETED', rubrics: [] }) })
    fireEvent.click(await screen.findByRole('button', { name: 'Thử tải lại' }))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(isBatchRubricPending('import-id')).toBe(false))
    expect(mocks.updateDraft).not.toHaveBeenCalled()
  })

  it('recovers backend data after reconnect without claiming AI completion', async () => {
    const refresh = vi.fn(async () => undefined)
    render(editor(refresh))
    act(() => { mocks.hubStarted?.() })
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(isBatchRubricCompleted('import-id')).toBe(false)
    expect(mocks.updateDraft).not.toHaveBeenCalled()
  })

  it('refreshes durable data while waiting even if no completion event arrives', async () => {
    vi.useFakeTimers()
    try {
      markBatchRubricPending('import-id')
      const refresh = vi.fn(async () => undefined)
      render(editor(refresh))
      await act(async () => { await vi.advanceTimersByTimeAsync(10_000) })
      expect(refresh).toHaveBeenCalledTimes(1)
      expect(isBatchRubricPending('import-id')).toBe(true)
      expect(isBatchRubricCompleted('import-id')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })
})
