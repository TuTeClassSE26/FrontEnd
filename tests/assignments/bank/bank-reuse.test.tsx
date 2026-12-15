import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from 'antd'
import dayjs from 'dayjs'
import { MemoryRouter } from 'react-router-dom'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// UI tests run alongside the whole suite: give async lookups room on a loaded machine.
const SLOW = { timeout: 10000 }
import { materialsApi } from '@/features/assignments/api/assignmentBank.api'
import { MaterialRepositoryContainer } from '@/features/assignments/components/teacher/bank/MaterialRepositoryContainer'
import { bankFileMeta } from '@/features/assignments/components/teacher/bank/MaterialFileCard'
import { reuseFormError } from '@/features/assignments/components/teacher/bank/ReuseBankAssignmentModal'
import type { BankAssignmentDetail, MaterialFile } from '@/features/assignments/types/assignmentBank.types'

vi.mock('@/features/assignments/api/assignmentBank.api', () => ({ materialsApi: {
  getFolders: vi.fn(), getBankMaterials: vi.fn(), createFolder: vi.fn(), renameFolder: vi.fn(), moveFolder: vi.fn(), moveMaterial: vi.fn(),
  deleteFolder: vi.fn(), getBankDetail: vi.fn(), getReuseTargets: vi.fn(), reuse: vi.fn(), createDraft: vi.fn(), removeFromBank: vi.fn(),
} }))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

const file: MaterialFile = {
  assignmentId: 'a-1', title: 'Kiểm tra chương 1', folderId: null, status: 'Closed', classId: 'class-9a', sessionId: null,
  lessonId: null, createdAt: '2026-09-13T00:00:00Z', concurrencyToken: 'version-1', className: 'Toán 9A', isExam: true,
  questionCount: 2, reuseCount: 1,
}

const detail: BankAssignmentDetail = {
  assignmentId: 'a-1', title: 'Kiểm tra chương 1', description: null, isExam: true, status: 'Closed', classId: 'class-9a',
  className: 'Toán 9A', gradeLevel: 'Grade9', totalScore: 10, durationMinutes: 45, createdAt: '2026-09-13T00:00:00Z',
  concurrencyToken: 'version-1',
  questions: [
    { questionId: 'q1', orderIndex: 1, questionType: 'MCQ', content: 'Căn bậc hai của 9', score: 4,
      options: [{ content: '3', isCorrect: true }, { content: '9', isCorrect: false }] },
    { questionId: 'q2', orderIndex: 2, questionType: 'ESSAY', content: 'Giải phương trình', score: 6, options: [] },
  ],
  reuses: [{ assignmentId: 'copy-1', classId: 'class-9b', className: 'Toán 9B', sessionStart: '2026-10-01T01:00:00Z',
    deadline: '2026-10-03T01:00:00Z', status: 'Published', createdAt: '2026-09-30T00:00:00Z' }],
}

function renderBank(entry = '/teacher/materials') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } })
  const Wrapper = ({ children }: PropsWithChildren) => (
    <MemoryRouter initialEntries={[entry]}>
      <QueryClientProvider client={client}><App>{children}</App></QueryClientProvider>
    </MemoryRouter>
  )
  return render(<MaterialRepositoryContainer />, { wrapper: Wrapper })
}

async function openMenu(item: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Thao tác bài tập' }, SLOW))
  fireEvent.click(await screen.findByText(item, undefined, SLOW))
}

beforeEach(() => {
  Object.values(materialsApi).forEach((method) => vi.mocked(method).mockReset())
  vi.mocked(materialsApi.getFolders).mockResolvedValue({ items: [], breadcrumbs: [] })
  vi.mocked(materialsApi.getBankMaterials).mockResolvedValue({ items: [file], totalCount: 1, page: 1, pageSize: 20 })
  vi.mocked(materialsApi.getBankDetail).mockResolvedValue(detail)
  vi.mocked(materialsApi.getReuseTargets).mockResolvedValue([])
})

describe('assignment bank: view, give again, remove', () => {
  it('shows class, question count and reuse count on the card', async () => {
    expect(bankFileMeta(file)).toBe('Toán 9A · 2 câu · đã giao lại 1 lần')
    expect(bankFileMeta({ ...file, className: null, questionCount: 0, reuseCount: 0 })).toBe('')
    renderBank()
    expect(await screen.findByText('Toán 9A · 2 câu · đã giao lại 1 lần', undefined, SLOW)).toBeInTheDocument()
  })

  it('opens every question with its answer and the reuse history', async () => {
    renderBank()
    await openMenu('Xem chi tiết')
    expect(await screen.findByText('Căn bậc hai của 9', undefined, SLOW)).toBeInTheDocument()
    expect(screen.getByText('Giải phương trình')).toBeInTheDocument()
    expect(screen.getByText('Đáp án').closest('li')).toHaveTextContent('3')
    expect(screen.getByText('Đã giao lại 1 lần')).toBeInTheDocument()
    expect(screen.getByText('Toán 9B')).toBeInTheDocument()
    expect(materialsApi.getBankDetail).toHaveBeenCalledWith('a-1', expect.anything())
  })

  it('takes an assignment out of the bank with its current version after confirming', async () => {
    vi.mocked(materialsApi.removeFromBank).mockResolvedValue(file)
    renderBank()
    await openMenu('Gỡ khỏi kho')
    const dialog = (await screen.findByText(/bài làm, điểm và các lần đã giao lại/, undefined, SLOW)).closest('.ant-modal') as HTMLElement
    expect(within(dialog).getByText(/bài làm, điểm và các lần đã giao lại vẫn được giữ nguyên/)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Gỡ khỏi kho' }))
    await waitFor(() => expect(materialsApi.removeFromBank).toHaveBeenCalledWith('a-1', 'version-1'), SLOW)
  })

  it('lists only classes with the same subject and grade, and tells when there are none', async () => {
    renderBank()
    await openMenu('Giao lại')
    expect(await screen.findByText('Bạn chưa có lớp nào cùng khối, cùng môn với bài này.', undefined, SLOW)).toBeInTheDocument()
    expect(materialsApi.getReuseTargets).toHaveBeenCalledWith('a-1', expect.anything())
  })

  it('asks for a session and a future deadline before giving again', async () => {
    vi.mocked(materialsApi.getReuseTargets).mockResolvedValue([
      { classId: 'class-9b', className: 'Toán 9B', isOriginalClass: false,
        sessions: [{ sessionId: 's1', startDateTime: '2026-12-10T01:00:00Z', endDateTime: '2026-12-10T02:00:00Z', lessonTitle: 'Bài 1' }] },
      // Two classes, so none is chosen for the teacher.
      { classId: 'class-9c', className: 'Toán 9C', isOriginalClass: false, sessions: [] },
    ])
    renderBank()
    await openMenu('Giao lại')
    const dialog = (await screen.findByText('Giao lại: Kiểm tra chương 1', undefined, SLOW)).closest('.ant-modal') as HTMLElement
    expect(await within(dialog).findByLabelText('Lớp', undefined, SLOW)).toBeInTheDocument()
    await waitFor(() => expect(within(dialog).getByLabelText('Thời lượng làm bài')).toHaveValue('45'), SLOW)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xem lại đề' }))
    expect(await within(dialog).findByText('Chọn buổi học.', undefined, SLOW)).toBeInTheDocument()
    expect(materialsApi.reuse).not.toHaveBeenCalled()

    const now = dayjs('2026-12-03T00:00:00Z')
    expect(reuseFormError({ sessionId: 's1', deadline: null }, now)).toBe('Chọn hạn làm bài.')
    expect(reuseFormError({ sessionId: 's1', deadline: '2026-12-02T00:00:00Z' }, now)).toBe('Hạn làm bài phải ở thời điểm tương lai.')
    expect(reuseFormError({ sessionId: 's1', deadline: '2026-12-05T00:00:00Z' }, now)).toBeNull()
  })
  it('opened from a session: the class and session are already chosen, the deadline comes next, then the review', async () => {
    vi.mocked(materialsApi.getReuseTargets).mockResolvedValue([
      { classId: 'class-9b', className: 'Toán 9B', isOriginalClass: false,
        sessions: [{ sessionId: 's1', startDateTime: '2099-12-10T01:00:00Z', endDateTime: '2099-12-10T02:00:00Z', lessonTitle: 'Bài 1' }] },
    ])
    renderBank('/teacher/materials?classId=class-9b&sessionId=s1')
    expect(await screen.findByText(/Chỉ hiện đề cùng khối, cùng môn/, undefined, SLOW)).toBeInTheDocument()
    expect(vi.mocked(materialsApi.getBankMaterials).mock.calls[0][5]).toBe('class-9b')
    await openMenu('Giao lại')
    const dialog = (await screen.findByText('Giao lại: Kiểm tra chương 1', undefined, SLOW)).closest('.ant-modal') as HTMLElement
    expect(await within(dialog).findByText('Toán 9B', undefined, SLOW)).toBeInTheDocument()
    expect(within(dialog).getByText(/Bài 1/)).toBeInTheDocument()
    // Class, session and the deadline (end of the session) are all filled in, so the review opens straight away.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xem lại đề' }))
    expect(await within(dialog).findByText('Xem lại trước khi công bố', undefined, SLOW)).toBeInTheDocument()
    expect(within(dialog).getByText('Công bố cho học sinh')).toBeInTheDocument()
    expect(materialsApi.reuse).not.toHaveBeenCalled()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Quay lại chỉnh' }))

    // Or make a draft to edit: needs only the session, and publishes nothing.
    vi.mocked(materialsApi.createDraft).mockResolvedValue({
      jobId: 'job-1', classId: 'class-9b', sessionId: 's1', subjectId: 'sub', gradeId: 'Grade9', title: 'Kiểm tra chương 1',
      questionCount: 2, visualCount: 0,
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo bản nháp để chỉnh sửa' }))
    await waitFor(() => expect(materialsApi.createDraft).toHaveBeenCalled(), SLOW)
    expect(vi.mocked(materialsApi.createDraft).mock.calls[0][0]).toEqual(
      { assignmentId: 'a-1', sessionId: 's1', title: 'Kiểm tra chương 1' })
    expect(materialsApi.reuse).not.toHaveBeenCalled()
    expect(materialsApi.reuse).not.toHaveBeenCalled()
  })
  it('opened from the assignment list of a class: the next session of that class is chosen, with its end as the deadline', async () => {
    vi.mocked(materialsApi.getReuseTargets).mockResolvedValue([
      { classId: 'class-9b', className: 'Toán 9B', isOriginalClass: false, sessions: [
        { sessionId: 's2', startDateTime: '2099-12-17T01:00:00Z', endDateTime: '2099-12-17T02:00:00Z', lessonTitle: 'Bài 2' },
        { sessionId: 's1', startDateTime: '2099-12-10T01:00:00Z', endDateTime: '2099-12-10T02:00:00Z', lessonTitle: 'Bài 1' },
      ] },
    ])
    renderBank('/teacher/materials?classId=class-9b')
    await openMenu('Giao lại')
    const dialog = (await screen.findByText('Giao lại: Kiểm tra chương 1', undefined, SLOW)).closest('.ant-modal') as HTMLElement
    expect(await within(dialog).findByText(/Bài 1/, undefined, SLOW)).toBeInTheDocument()
    expect(within(dialog).queryByText(/Bài 2/)).not.toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xem lại đề' }))
    expect(await within(dialog).findByText('Xem lại trước khi công bố', undefined, SLOW)).toBeInTheDocument()
  })
})
