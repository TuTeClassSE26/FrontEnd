import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignmentWorkflowContainer } from '@/features/assignments/components/teacher/AssignmentWorkflowContainer'

const state = vi.hoisted(() => ({
  jobQuery: {} as Record<string, unknown>,
  reviewQuery: {} as Record<string, unknown>,
}))

vi.mock('@/features/assignments/hooks/teacher/useAssignmentProcessing', () => ({
  useAssignmentProcessing: () => state.jobQuery,
  useRememberAssignmentImportJob: () => undefined,
}))

vi.mock('@/features/assignments/hooks/teacher/useAssignmentReview', () => ({
  useAssignmentReview: () => state.reviewQuery,
}))

vi.mock('@/features/classes', () => ({
  useTeacherClasses: () => ({ data: [{ classId: 'class-1', className: 'Lớp 9A' }], isLoading: false }),
  useClassSettingsQuery: () => ({ data: { className: 'Lớp 9A', subject: { subjectName: 'Toán' } } }),
}))

vi.mock('@/features/assignments/components/teacher/editor/AssignmentEditorContainer', async () => {
  const React = await import('react')
  return {
    AssignmentEditorContainer: ({ onRegisterSaveAll }: { onRegisterSaveAll: (handler: (() => Promise<boolean>) | null) => void }) => {
      React.useEffect(() => {
        onRegisterSaveAll(async () => true)
        return () => onRegisterSaveAll(null)
      }, [onRegisterSaveAll])
      return <div>Màn hình chỉnh sửa đề</div>
    },
  }
})

vi.mock('@/features/assignments/components/teacher/settings/AssignmentSettingsContainer', () => ({
  AssignmentSettingsContainer: () => <div>Màn hình thiết lập</div>,
}))

const job = {
  jobId: 'job-1',
  status: 'REVIEW_REQUIRED',
  progress: 100,
  currentStage: 'COMPLETED',
  examName: 'Đề Toán',
  classId: 'class-1',
}

const review = {
  job,
  className: 'Lớp 9A',
  subjectName: 'Toán',
  subjectId: 'subject-1',
  gradeLevel: '9',
  sessionId: 'session-1',
  originalFileName: 'de-toan.pdf',
  previewPdfUrl: null,
  questions: [],
  reviewIssues: [],
  blocks: [],
}

function renderWorkflow(requestedStep = 'editor') {
  const onStepChange = vi.fn()
  const view = render(
    <MemoryRouter>
      <AssignmentWorkflowContainer
        jobId="job-1"
        requestedStep={requestedStep}
        onStepChange={onStepChange}
        onBackToUpload={vi.fn()}
        onBackToAssignments={vi.fn()}
      />
    </MemoryRouter>,
  )
  return { ...view, onStepChange }
}

describe('AssignmentWorkflowContainer lifecycle', () => {
  beforeEach(() => {
    Object.assign(state.jobQuery, { data: undefined, error: null, isLoading: true, isError: false, refetch: vi.fn() })
    Object.assign(state.reviewQuery, { data: undefined, error: null, isLoading: false, isError: false, refetch: vi.fn() })
  })

  it('keeps the same Hook order when loading changes to Editor', async () => {
    const view = renderWorkflow()
    expect(document.querySelector('.ant-skeleton')).toBeInTheDocument()

    Object.assign(state.jobQuery, { data: job, isLoading: false })
    Object.assign(state.reviewQuery, { data: review, isLoading: false })
    view.rerender(
      <MemoryRouter>
        <AssignmentWorkflowContainer jobId="job-1" requestedStep="editor" onStepChange={view.onStepChange} onBackToUpload={vi.fn()} onBackToAssignments={vi.fn()} />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Màn hình chỉnh sửa đề')).toBeInTheDocument()
  })

  it('recovers from an API error and can continue to Settings', async () => {
    Object.assign(state.jobQuery, { isLoading: false, isError: true, error: new Error('Mất kết nối') })
    const view = renderWorkflow()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(state.jobQuery.refetch).toHaveBeenCalledOnce()

    Object.assign(state.jobQuery, { data: job, isError: false, error: null })
    Object.assign(state.reviewQuery, { data: review, isLoading: false })
    view.rerender(
      <MemoryRouter>
        <AssignmentWorkflowContainer jobId="job-1" requestedStep="editor" onStepChange={view.onStepChange} onBackToUpload={vi.fn()} onBackToAssignments={vi.fn()} />
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: /Tiếp: Thiết lập bài tập/ }))
    await waitFor(() => expect(view.onStepChange).toHaveBeenCalledWith('settings'))
  })

  it('uses the route class when Backend status and tracker do not provide classId', async () => {
    const jobWithoutClass = { ...job, classId: '' }
    Object.assign(state.jobQuery, { data: jobWithoutClass, isLoading: false, isError: false, error: null })
    Object.assign(state.reviewQuery, { data: { ...review, job: jobWithoutClass }, isLoading: false, isError: false })
    const onBackToAssignments = vi.fn()

    render(
      <MemoryRouter>
        <AssignmentWorkflowContainer
          jobId="job-1"
          requestedClassId="class-from-route"
          requestedStep="editor"
          onStepChange={vi.fn()}
          onBackToUpload={vi.fn()}
          onBackToAssignments={onBackToAssignments}
        />
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Quay lại danh sách bài tập' }))
    expect(onBackToAssignments).toHaveBeenCalledWith('class-from-route')
  })

  it('keeps the route class when redirecting a processing job without metadata', async () => {
    Object.assign(state.jobQuery, {
      data: { ...job, classId: '', status: 'PROCESSING' },
      isLoading: false,
      isError: false,
      error: null,
    })
    const onBackToAssignments = vi.fn()

    render(
      <MemoryRouter>
        <AssignmentWorkflowContainer
          jobId="job-1"
          requestedClassId="class-from-route"
          requestedStep="editor"
          onStepChange={vi.fn()}
          onBackToUpload={vi.fn()}
          onBackToAssignments={onBackToAssignments}
        />
      </MemoryRouter>,
    )

    await waitFor(() => expect(onBackToAssignments).toHaveBeenCalledWith('class-from-route'))
  })
})
