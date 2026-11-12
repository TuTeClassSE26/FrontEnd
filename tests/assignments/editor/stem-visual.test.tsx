import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mapAttemptQuestions } from '@/features/submissions/services/studentAttemptMapper'
import type { StudentAttemptResponse } from '@/features/submissions/types/studentAttemptApi.types'
import { AssignmentQuestionPlayer } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { StemVisualReviewContainer } from '@/features/assignments/components/teacher/editor/StemVisualReviewContainer'
import { StemVisualReviewPanel } from '@/features/assignments/components/teacher/editor/StemVisualReviewPanel'
import { stemVisualApi } from '@/features/assignments/api/stemVisual.api'
vi.mock('@/features/assignments/api/stemVisual.api', () => ({ stemVisualApi: { review: vi.fn(), select: vi.fn(), regenerate: vi.fn(), confirmQuestion: vi.fn(), confirmAndRegenerate: vi.fn() } }))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({ AssignmentRichContent: ({ content }: { content: string }) => <div>{content}</div> }))
afterEach(() => { cleanup(); vi.clearAllMocks() })
const visual = { visualId: 'v1', visualVersion: 3, url: 'https://storage.test/approved.svg', mimeType: 'image/svg+xml', placement: 'afterStemBeforeChoices' }
const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const outputHash = 'a'.repeat(64)
const candidate = { operationId: 'op1', visualId: 'v1', visualVersion: 3, questionVersion: 2, snapshotHash: 'hash2', status: 'REVIEW_REQUIRED', necessity: 'required' as const, outputUrl: visual.url, outputHash, approvedByUserId: null, approvedAt: null }
const review = { questionId: id, questionVersion: 2, snapshotHash: 'hash2', verificationStatus: 'passed', candidates: [candidate], visual: { canApprove: true, canRegenerate: true, canRemove: false, canConfirmQuestion: false } }
function panel(dirty = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(<QueryClientProvider client={client}><StemVisualReviewContainer jobId={id} questionId={id} revision={2} dirty={dirty}>
    {({ toolbar, content }) => <div>{toolbar}{content}</div>}
  </StemVisualReviewContainer></QueryClientProvider>)
}
describe('STEM visual delivery', () => {
  it('keeps each approved visual bound to its question even when display order differs', () => {
    const response = { examId: 'exam', questions: [
      { questionId: 'q2', orderIndex: 1, questionType: 'MCQ', content: 'Stem 2', score: 1, choices: [], visual },
      { questionId: 'q1', orderIndex: 2, questionType: 'ESSAY', content: 'Stem 1', score: 1, choices: [] },
    ] } as unknown as StudentAttemptResponse
    const questions = mapAttemptQuestions(response)
    expect(questions[0].visual).toEqual(visual)
    expect(questions[1].visual).toBeNull()
  })
  it('renders the approved SVG after stem and before choices', () => {
    const { container } = render(<AssignmentQuestionPlayer questionNumber={1} content="Stem" visual={visual} options={[{ optionId: 'a', label: 'A', content: 'Choice' }]} flagged={false} isFirst isLast />)
    const stem = screen.getByText('Stem')
    const image = screen.getByAltText('Hình minh họa câu hỏi')
    const choice = screen.getByText('Choice')
    expect(image.getAttribute('src')).toBe(visual.url)
    expect(stem.compareDocumentPosition(image) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(image.compareDocumentPosition(choice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(container.querySelector('figure')).toBeTruthy()
  })
  it('shows the automatically saved image without a manual approval action', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({ ...review, candidates: [{ ...candidate, status: 'APPROVED', approvedByUserId: id }] })
    panel()
    expect(await screen.findByAltText('Hình minh họa câu hỏi')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Duyệt hình' })).toBeNull()
    expect(stemVisualApi.select).not.toHaveBeenCalled()
  })
  it('lets the teacher delete an automatically saved required image', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({ ...review, candidates: [{ ...candidate, status: 'APPROVED', approvedByUserId: id }] })
    vi.mocked(stemVisualApi.select).mockResolvedValue(undefined)
    panel()
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa hình' }))
    await waitFor(() => expect(stemVisualApi.select).toHaveBeenCalledWith(id, id, 'reject', {
      questionVersion: 2, snapshotHash: 'hash2', visualId: 'v1', visualVersion: 3, expectedOutputHash: outputHash,
    }))
  })
  it('uses the optional removal action when the backend allows it', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [{ ...candidate, status: 'APPROVED', necessity: 'optional', approvedByUserId: id }],
      visual: { ...review.visual, canRemove: true },
    })
    vi.mocked(stemVisualApi.select).mockResolvedValue(undefined)
    panel()
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa hình' }))
    await waitFor(() => expect(stemVisualApi.select).toHaveBeenCalledWith(id, id, 'remove', {
      questionVersion: 2, snapshotHash: 'hash2', visualId: 'v1', visualVersion: 3, expectedOutputHash: outputHash,
    }))
  })
  it('blocks visual actions and hides the old preview while edits are unsaved', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue(review)
    panel(true)
    await screen.findByText('Lưu câu hỏi để xem hình hiện tại.')
    expect(screen.queryByRole('button', { name: 'Duyệt hình' })).toBeNull()
    expect(screen.queryByAltText('Hình minh họa câu hỏi')).toBeNull()
    expect(stemVisualApi.select).not.toHaveBeenCalled()
  })
  it('does not offer approval for candidates bound to an old question revision', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({ ...review, questionVersion: 4, snapshotHash: 'hash4' })
    panel()
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: 'Duyệt hình' })).toBeNull()
    expect(screen.queryByAltText('Hình minh họa câu hỏi')).toBeNull()
  })
  it('uses backend capabilities and explains why a question cannot generate a visual', async () => {
    vi.mocked(stemVisualApi.confirmAndRegenerate).mockResolvedValue({ ...review, questionVersion: 3, snapshotHash: 'confirmed-hash' })
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      verificationStatus: 'needs_review',
      candidates: [],
      visual: { canApprove: false, canRegenerate: false, canRemove: false, canConfirmQuestion: true },
    })
    panel()
    const add = await screen.findByRole('button', { name: 'Tạo hình minh họa' })
    await waitFor(() => expect(add).not.toBeDisabled())
    expect(screen.queryByText('Tạo hình minh họa STEM bằng AI cho câu hỏi này?')).toBeNull()
    fireEvent.click(add)
    expect(await screen.findByText('Tạo hình minh họa STEM bằng AI cho câu hỏi này?')).toBeTruthy()
    expect(screen.getByText('Phiên bản câu hỏi hiện tại sẽ được xác nhận khi tạo hình.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tạo hình', exact: true }))
    await waitFor(() => expect(stemVisualApi.confirmAndRegenerate).toHaveBeenCalledWith(id, id,
      expect.objectContaining({ questionVersion: 2, snapshotHash: 'hash2' })))
    expect(stemVisualApi.regenerate).not.toHaveBeenCalled()
  })

  it('enables visual creation from the confirmed response even while status stays needs_review', async () => {
    const unconfirmed = { ...review, questionVersion: 2, verificationStatus: 'needs_review', candidates: [],
      visual: { canApprove: false, canRegenerate: false, canRemove: false, canConfirmQuestion: true } }
    const confirmed = { ...unconfirmed, questionVersion: 3, snapshotHash: 'confirmed-hash',
      visual: { ...unconfirmed.visual, canRegenerate: true, canConfirmQuestion: false } }
    vi.mocked(stemVisualApi.review).mockResolvedValue(unconfirmed)
    vi.mocked(stemVisualApi.confirmAndRegenerate).mockResolvedValue(confirmed)
    panel()
    const add = await screen.findByRole('button', { name: 'Tạo hình minh họa' })
    await waitFor(() => expect(add).not.toBeDisabled())
    fireEvent.click(add)
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo hình', exact: true }))
    await waitFor(() => expect(add).not.toBeDisabled())
    expect(stemVisualApi.confirmAndRegenerate).toHaveBeenCalledWith(id, id,
      expect.objectContaining({ questionVersion: 2, snapshotHash: 'hash2' }))
    expect(screen.queryByText('Xem lại nội dung và đáp án, rồi xác nhận câu hỏi trước khi tạo hình.')).toBeNull()
  })

  it('honors backend capability even when AI verification passed', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [],
      visual: { canApprove: false, canRegenerate: false, canRemove: false, canConfirmQuestion: true },
    })
    panel()
    const add = await screen.findByRole('button', { name: 'Tạo hình minh họa' })
    await waitFor(() => expect(add).not.toBeDisabled())
    fireEvent.click(add)
    expect(await screen.findByText('Tạo hình minh họa STEM bằng AI cho câu hỏi này?')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tạo hình', exact: true })).toBeTruthy()
  })

  it('shows loading and then a retryable error when the visual request fails', async () => {
    vi.mocked(stemVisualApi.review).mockRejectedValue(new Error('network'))
    panel()
    expect(screen.getByText('Đang tải hình...')).toBeTruthy()
    expect(await screen.findByText('Không tải được hình')).toBeTruthy()
    fireEvent.click(screen.getByText('Thử lại'))
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalledTimes(2))
  })
  it('shows one create control beside the editor when there is no image', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({ ...review, candidates: [] })
    vi.mocked(stemVisualApi.regenerate).mockResolvedValue({ operationId: 'op-2' })
    panel()
    const add = await screen.findByRole('button', { name: 'Tạo hình minh họa' })
    await waitFor(() => expect(add).not.toBeDisabled())
    fireEvent.click(add)
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo hình' }))
    await waitFor(() => expect(stemVisualApi.regenerate).toHaveBeenCalled())
  })
  it('does not show the create control when teacher has already assigned an image', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({ ...review, candidates: [] })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    render(<QueryClientProvider client={client}><StemVisualReviewContainer jobId={id} questionId={id} revision={2} hasExistingImage>
      {({ toolbar, content }) => <div>{toolbar}{content}</div>}
    </StemVisualReviewContainer></QueryClientProvider>)
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: 'Tạo hình minh họa' })).toBeNull()
  })
  it('displays specific reason when stem visual feature is disabled on the system', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [],
      visual: {
        canApprove: false,
        canRegenerate: false,
        canRemove: false,
        canConfirmQuestion: false,
        cannotRegenerateReason: 'Tạo hình chưa được bật trên hệ thống',
      },
    })
    panel()
    const add = await screen.findByRole('button', { name: 'Tạo hình minh họa' })
    expect(add).toBeDisabled()
    expect(await screen.findByText('Tạo hình chưa được bật trên hệ thống')).toBeTruthy()
  })
  it('shows a failed generation reason in the teacher editor', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [{ ...candidate, status: 'UNSUPPORTED', outputUrl: null,
        terminalOutcome: { decisionReason: 'Đề chưa khớp mẫu tam giác.' } }],
    })
    panel()
    expect(await screen.findByText('Đề chưa khớp mẫu tam giác.')).toBeTruthy()
    expect(screen.queryByAltText('Hình minh họa câu hỏi')).toBeNull()
  })
  it('shows backend failure codes when no readable reason is supplied', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [{ ...candidate, status: 'FAILED', outputUrl: null,
        terminalOutcome: { failedStage: 'G1', errorCode: 'BLOCKED_BY_QUESTION', detailCode: 'QUESTION_DATA_INCOMPLETE' } }],
    })
    panel()
    expect(await screen.findByText('Tạo hình thất bại ở bước G1: BLOCKED_BY_QUESTION / QUESTION_DATA_INCOMPLETE.')).toBeTruthy()
  })
  it('does not treat a default PENDING status as an active generation', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [],
      visual: { ...review.visual, generationStatus: 'PENDING', activeOperationId: null },
    })
    panel()
    expect(await screen.findByText('Chưa có yêu cầu tạo hình cho phiên bản câu hỏi này.')).toBeTruthy()
    expect(screen.queryByText('Đang tạo hình...')).toBeNull()
  })
  it('closes the one confirmation modal immediately after creating the visual', () => {
    const unconfirmed = { ...review, candidates: [], visual: { ...review.visual, canConfirmQuestion: true } }
    const props = { mode: 'edit' as const, loading: false, loadError: false, refreshing: false,
      dirty: false, action: vi.fn(), actionPending: false,
      actionError: null, refresh: vi.fn() }
    const content = ({ toolbar, content }: { toolbar: React.ReactNode; content: React.ReactNode }) => <div>{toolbar}{content}</div>
    const { rerender } = render(<StemVisualReviewPanel {...props} review={unconfirmed}>{content}</StemVisualReviewPanel>)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo hình minh họa' }))
    expect(screen.getByText('Tạo hình minh họa STEM bằng AI cho câu hỏi này?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tạo hình', exact: true }))
    expect(props.action).toHaveBeenCalledTimes(1)
    expect(props.action).toHaveBeenCalledWith({ action: 'confirm-question' })
    rerender(<StemVisualReviewPanel {...props} review={{ ...review, candidates: [] }} actionPending pendingAction="confirm-question">{content}</StemVisualReviewPanel>)
    expect(screen.queryByText('Tạo hình minh họa STEM bằng AI cho câu hỏi này?')).toBeNull()
  })
  it('hides optional visual pipeline messages when the question does not need a figure', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      snapshot: { visualRole: 'none', figureSource: null },
      candidates: [{
        ...candidate,
        status: 'BLOCKED_BY_QUESTION',
        necessity: 'optional',
        outputUrl: null,
        terminalOutcome: {
          reason: "Upstream question verification status is 'needs_review', expected 'PASSED'",
        },
      }],
    })
    panel()
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/needs_review/)).toBeNull()
  })
  it('hides unsupported-scope messages for optional auto visuals', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      snapshot: { visualRole: 'none', figureSource: null },
      candidates: [{
        ...candidate,
        status: 'UNSUPPORTED',
        necessity: 'optional',
        outputUrl: null,
        terminalOutcome: {
          reason: 'Question involves domain outside supported scope or unsupported visual request.',
        },
      }],
    })
    panel()
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/supported scope/i)).toBeNull()
  })
  it('does not show an alert for an automatic not-required decision', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [{ ...candidate, status: 'NOT_REQUIRED', outputUrl: null }],
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    render(<QueryClientProvider client={client}>
      <StemVisualReviewContainer mode="preview" jobId={id} questionId={id} revision={2} />
    </QueryClientProvider>)
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('does not show an alert for a disabled visual decision', async () => {
    vi.mocked(stemVisualApi.review).mockResolvedValue({
      ...review,
      candidates: [{ ...candidate, status: 'DISABLED', outputUrl: null }],
      visual: { ...review.visual, cannotRegenerateReason: 'Tạo hình đang tắt cho đề này.' },
    })
    panel()
    await waitFor(() => expect(stemVisualApi.review).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
