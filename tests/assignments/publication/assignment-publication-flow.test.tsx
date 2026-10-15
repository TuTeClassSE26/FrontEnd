import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignmentSettingsContainer } from '@/features/assignments/components/teacher/settings/AssignmentSettingsContainer'
import { useAssignmentPublicationSettings } from '@/features/assignments/hooks/teacher/useAssignmentPublicationSettings'
import { usePublishAssignment } from '@/features/assignments/hooks/teacher/usePublishAssignment'
import { useVerifyAssignment } from '@/features/assignments/hooks/teacher/useVerifyAssignment'
import { useReopenAssignmentReview } from '@/features/assignments/hooks/teacher/useReopenAssignmentReview'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'

vi.mock('@/features/assignments/hooks/teacher/useAssignmentPublicationSettings', () => ({
  useAssignmentPublicationSettings: vi.fn(),
}))
vi.mock('@/features/assignments/hooks/teacher/usePublishAssignment', () => ({ usePublishAssignment: vi.fn() }))
vi.mock('@/features/assignments/hooks/teacher/useVerifyAssignment', () => ({ useVerifyAssignment: vi.fn() }))
vi.mock('@/features/assignments/hooks/teacher/useReopenAssignmentReview', () => ({ useReopenAssignmentReview: vi.fn() }))
vi.mock('antd', () => ({ message: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/features/assignments/components/teacher/settings/AssignmentSettingsScreen', () => ({
  AssignmentSettingsBackAction: () => null,
  AssignmentSettingsPublishAction: (props: { status: string; onPublishRequest: () => void }) => <button type="button" onClick={props.onPublishRequest}>
    {props.status === 'VERIFIED' ? 'retry-publish' : 'request-publish'}
  </button>,
  AssignmentSettingsScreen: (props: { dialogOpen: boolean; onConfirm: () => void }) => props.dialogOpen
    ? <button type="button" onClick={props.onConfirm}>confirm-publication</button>
    : null,
}))

const useSettings = vi.mocked(useAssignmentPublicationSettings)
const usePublish = vi.mocked(usePublishAssignment)
const useVerify = vi.mocked(useVerifyAssignment)
const useReopen = vi.mocked(useReopenAssignmentReview)
const verify = vi.fn()
const publish = vi.fn()
const applyPublishError = vi.fn()

const review: AssignmentReview = {
  job: {
    jobId: '11111111-1111-1111-1111-111111111111',
    status: 'REVIEW_REQUIRED',
    progress: 100,
    currentStage: 'COMPLETED',
    examName: 'Đề Toán',
    classId: '33333333-3333-3333-3333-333333333333',
  },
  className: 'Lớp 9A',
  subjectName: 'Toán',
  subjectId: '55555555-5555-5555-5555-555555555555',
  gradeLevel: 'Grade9',
  sessionId: '44444444-4444-4444-4444-444444444444',
  durationMinutes: null,
  originalFileName: '',
  previewPdfUrl: null,
  questions: [{
    questionId: '66666666-6666-6666-6666-666666666666',
    type: 'MULTIPLE_CHOICE',
    selectionMode: 'SINGLE',
    content: '1 + 1 bằng bao nhiêu?',
    score: 1,
    orderIndex: 1,
    explanation: null,
    reviewIssues: [],
    options: [
      { optionId: '77777777-7777-7777-7777-777777777777', content: '2', isCorrect: true, orderIndex: 1 },
      { optionId: '88888888-8888-8888-8888-888888888888', content: '3', isCorrect: false, orderIndex: 2 },
    ],
  }],
  reviewIssues: [],
  blocks: [],
}

const publishInput = {
  sessionId: '44444444-4444-4444-4444-444444444444',
  deadline: '2099-09-01T10:00:00.000Z',
  durationMinutes: null,
}

function TestQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      }),
  )

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

function SettingsView({
  status,
  onPublished,
}: {
  status: 'REVIEW_REQUIRED' | 'VERIFIED'
  onPublished: (classId: string) => void
}) {
  return (
    <AssignmentSettingsContainer
      jobId={review.job.jobId}
      status={status}
      review={review}
      classId={review.job.classId}
      className={review.className}
      subjectName={review.subjectName}
      onBackToEditor={vi.fn()}
      onPublished={onPublished}
      render={(content, actions) => (
        <>
          {actions.leading}
          {actions.trailing}
          {content}
        </>
      )}
    />
  )
}

function renderSettings(status: 'REVIEW_REQUIRED' | 'VERIFIED', onPublished = vi.fn()) {
  return render(
    <TestQueryProvider>
      <SettingsView status={status} onPublished={onPublished} />
    </TestQueryProvider>,
  )
}

async function confirmDialog() {
  fireEvent.click(await screen.findByRole('button', { name: 'confirm-publication' }))
}

describe('assignment publication flow', () => {
  beforeEach(() => {
    verify.mockReset()
    publish.mockReset()
    applyPublishError.mockReset()
    applyPublishError.mockResolvedValue(true)
    useSettings.mockReturnValue({
      draft: publishInput,
      availableSessions: [{
        sessionId: publishInput.sessionId,
        classId: review.job.classId,
        className: review.className,
        subjectName: review.subjectName,
        startDateTime: '2099-09-01T08:00:00.000Z',
        endDateTime: '2099-09-01T09:30:00.000Z',
        isOnline: false,
        status: 'Scheduled',
      }],
      selectedSession: undefined,
      errors: {},
      isValid: true,
      isLoading: false,
      error: null,
      selectSession: vi.fn(),
      setDeadline: vi.fn(),
      setDurationMinutes: vi.fn(),
      applyPublishError,
      publishInput,
    } as ReturnType<typeof useAssignmentPublicationSettings>)
    useVerify.mockReturnValue({ isPending: false, isSuccess: false, mutateAsync: verify } as unknown as ReturnType<typeof useVerifyAssignment>)
    usePublish.mockReturnValue({ isPending: false, mutateAsync: publish } as unknown as ReturnType<typeof usePublishAssignment>)
    useReopen.mockReturnValue({ isPending: false, mutateAsync: vi.fn() } as unknown as ReturnType<typeof useReopenAssignmentReview>)
  })

  it('verifies before publishing and retries Publish without verifying again', async () => {
    const publishError = { isAxiosError: true, response: { data: { code: 'INVALID_DEADLINE' } } }
    verify.mockResolvedValue({})
    publish.mockRejectedValueOnce(publishError).mockResolvedValueOnce({
      assignmentId: '22222222-2222-2222-2222-222222222222',
      classId: review.job.classId,
      sessionId: publishInput.sessionId,
      deadline: publishInput.deadline,
      durationMinutes: null,
      status: 'PUBLISHED',
    })
    const onPublished = vi.fn()
    const view = renderSettings('REVIEW_REQUIRED', onPublished)

    fireEvent.click(screen.getByRole('button', { name: 'request-publish' }))
    await confirmDialog()
    await waitFor(() => expect(applyPublishError).toHaveBeenCalledWith(publishError))
    expect(verify).toHaveBeenCalledOnce()
    expect(publish).toHaveBeenCalledTimes(1)

    view.rerender(
      <TestQueryProvider>
        <SettingsView status="VERIFIED" onPublished={onPublished} />
      </TestQueryProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'retry-publish' }))
    await confirmDialog()

    await waitFor(() => expect(onPublished).toHaveBeenCalledWith(review.job.classId))
    expect(verify).toHaveBeenCalledOnce()
    expect(publish).toHaveBeenCalledTimes(2)
    expect(publish).toHaveBeenLastCalledWith(publishInput)
  })
})
