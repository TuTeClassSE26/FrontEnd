import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from 'antd'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'
import LearningPathPage from '@/features/learning-path/pages/LearningPathPage'
import type { LearningPathTracking } from '@/features/learning-path/types/learningPathApi.types'
import { timeAgo } from '@/features/learning-path/utils/learningPathPresentation'
import { activity, detail, stage, summary } from './fixtures'

vi.mock('@/features/learning-path/api/learningPath.api', () => ({
  learningPathApi: {
    listForTeacher: vi.fn(),
    getForTeacher: vi.fn(),
    getReport: vi.fn(),
  },
}))
vi.mock('@/features/classes', () => ({
  useTeacherClasses: () => ({
    data: [{ classId: 'class-1', className: '10A1', studentCount: 2, imageUrl: null, status: 'Active', tone: 'blue' }],
    isLoading: false,
  }),
  useClassStudentOptions: (classId: string | undefined) => ({
    data: classId ? [{ studentId: 'student-1', fullName: 'Bảo Khang', email: 'k@example.test', avatarUrl: null }] : undefined,
    isLoading: false,
    isError: false,
  }),
}))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

function row(overrides: Partial<LearningPathTracking> = {}): LearningPathTracking {
  return {
    summary: summary({ completedActivities: 2, totalActivities: 10, progressPercent: 20 }),
    className: '10A1',
    studentName: 'Bảo Khang',
    studentAvatarUrl: null,
    completedStages: 1,
    totalStages: 4,
    currentStageTitle: 'Bài A: Phương trình bậc hai',
    currentActivityId: 'act-3',
    currentActivityTitle: 'Luyện Thông hiểu',
    currentActivityKind: 'QUIZ',
    currentSessionDate: '2026-11-18',
    expectedActivities: 5,
    behindActivities: 3,
    failedCheckpoints: 0,
    averageScorePercent: 75,
    lastActivityAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    needsAttention: true,
    ...overrides,
  }
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <App>{children}</App>
    </QueryClientProvider>
  )
  return render(<LearningPathPage />, { wrapper })
}

beforeEach(() => {
  vi.mocked(learningPathApi.listForTeacher).mockResolvedValue([
    row(),
    row({
      summary: summary({ learningPathId: 'path-2', title: 'Lộ trình nháp', status: 'DRAFT', publishedAt: null }),
      studentName: 'An Nhiên',
      currentActivityId: null,
      currentActivityTitle: null,
      currentActivityKind: null,
      currentStageTitle: null,
      behindActivities: 0,
      needsAttention: false,
      lastActivityAt: null,
    }),
  ])
  vi.mocked(learningPathApi.getForTeacher).mockResolvedValue(
    detail([stage({ activities: [activity({ title: 'Luyện Nhận biết: Bài A' })] })]),
  )
})

describe('teacher learning path management page', () => {
  it('lists every path from the API with position, lag and stats', async () => {
    renderPage()

    expect(await screen.findByText('Lộ trình nháp')).toBeInTheDocument()
    expect(learningPathApi.listForTeacher).toHaveBeenCalledWith({ classId: undefined })
    expect(screen.getByText('Chậm 3 hoạt động')).toBeInTheDocument()
    expect(screen.getByText(/Luyện tập: Luyện Thông hiểu/)).toBeInTheDocument()
    expect(screen.getByText('2/10 hoạt động · chặng 1/4')).toBeInTheDocument()
    expect(screen.getByText('Chưa gửi cho học sinh')).toBeInTheDocument()
    expect(screen.getByText('2 giờ trước')).toBeInTheDocument()
    // No more "saved on this browser" prototype.
    expect(screen.queryByText(/trình duyệt/)).not.toBeInTheDocument()

    const attention = screen.getByRole('button', { name: /Cần chú ý/ })
    expect(within(attention).getByText('1')).toBeInTheDocument()
    fireEvent.click(attention)
    await waitFor(() => expect(screen.queryByText('Lộ trình nháp')).not.toBeInTheDocument())
    expect(screen.getByText('Lộ trình Toán: Phương trình bậc hai')).toBeInTheDocument()
  })

  it('searches by student name and opens the detail on click', async () => {
    renderPage()
    await screen.findByText('Lộ trình nháp')

    fireEvent.change(screen.getByLabelText('Tìm học sinh hoặc tên lộ trình'), { target: { value: 'nhiên' } })
    expect(screen.queryByText('Lộ trình Toán: Phương trình bậc hai')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Tìm học sinh hoặc tên lộ trình'), { target: { value: '' } })

    fireEvent.click(screen.getByText('Lộ trình Toán: Phương trình bậc hai'))
    expect(await screen.findByText('Luyện Nhận biết: Bài A')).toBeInTheDocument()
    expect(learningPathApi.getForTeacher).toHaveBeenCalledWith('path-1')
  })

  it('asks for class and student before the create form', async () => {
    renderPage()
    await screen.findByText('Lộ trình nháp')
    fireEvent.click(screen.getByRole('button', { name: /Tạo lộ trình/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Tiếp tục' })).toBeDisabled()
  })
})

describe('timeAgo', () => {
  const now = new Date('2026-11-16T10:00:00Z')
  it('formats recent times in Vietnamese', () => {
    expect(timeAgo(null, now)).toBe('Chưa bắt đầu')
    expect(timeAgo('2026-11-16T09:59:40Z', now)).toBe('Vừa xong')
    expect(timeAgo('2026-11-16T09:45:00Z', now)).toBe('15 phút trước')
    expect(timeAgo('2026-11-14T10:00:00Z', now)).toBe('2 ngày trước')
  })
})
