import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assignmentImportApi } from '@/features/assignments/api/assignmentImport.api'
import { useQuestionAiEdit } from '@/features/assignments/hooks/teacher/useQuestionAiEdit'
import type { QuestionAiEdit } from '@/features/assignments/types/assignmentReview.types'

vi.mock('@/features/assignments/api/assignmentImport.api', () => ({
  assignmentImportApi: {
    requestQuestionAiEdit: vi.fn(),
    getQuestionAiEdit: vi.fn(),
  },
}))

const requestQuestionAiEdit = vi.mocked(assignmentImportApi.requestQuestionAiEdit)
const getQuestionAiEdit = vi.mocked(assignmentImportApi.getQuestionAiEdit)

const snapshot = {
  prompt: 'Rút gọn đề',
  content: 'Đề cũ',
  questionType: 'MCQ' as const,
  explanation: null,
  choices: [{ optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1, label: 'A' }],
}

const completed: QuestionAiEdit = {
  editId: 'edit-1',
  jobId: 'job-1',
  questionId: 'q-1',
  status: 'completed',
  warning: 'Kiểm tra công thức',
  errorMessage: null,
  proposedQuestion: {
    questionId: 'q-1',
    orderIndex: 1,
    questionType: 'MCQ',
    content: 'Đề do AI rút gọn',
    score: 2,
    explanation: null,
    choices: [],
    reviewIssues: [],
  },
}

describe('useQuestionAiEdit', () => {
  let queryClient: QueryClient
  let unmountHook: (() => void) | undefined

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    requestQuestionAiEdit.mockReset()
    getQuestionAiEdit.mockReset()
    unmountHook = undefined
  })

  afterEach(() => {
    unmountHook?.()
    queryClient.clear()
  })

  it('posts then polls until the proposed question is ready', async () => {
    requestQuestionAiEdit.mockResolvedValueOnce({ editId: 'edit-1', status: 'queued' })
    getQuestionAiEdit.mockResolvedValue(completed)

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result, unmount } = renderHook(() => useQuestionAiEdit('job-1'), { wrapper })
    unmountHook = unmount

    await act(async () => {
      await result.current.request('q-1', snapshot)
    })

    await waitFor(() => expect(result.current.proposedQuestion?.content).toBe('Đề do AI rút gọn'))
    expect(requestQuestionAiEdit).toHaveBeenCalledWith('job-1', 'q-1', snapshot)
    expect(getQuestionAiEdit).toHaveBeenCalledWith('job-1', 'edit-1')
    expect(result.current.warning).toBe('Kiểm tra công thức')
    expect(result.current.pending).toBe(false)
  })
})
