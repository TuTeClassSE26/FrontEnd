import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from 'antd'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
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
    getSuggestion: vi.fn(),
    create: vi.fn(),
    publish: vi.fn(),
  },
}))
vi.mock('@/features/classes', () => ({
  // The shared class switcher heads the page, as on the other teacher pages.
  TeacherClassSelector: ({ heading, selectedClass }: { heading: string; selectedClass: { className: string } | null }) => (
    <h1>
      {heading} {selectedClass?.className}
    </h1>
  ),
  useTeacherClassFilter: () => ({ status: 'All', cycleStatus: () => undefined }),
  pickDefaultTeacherClass: (classes?: { status?: string }[]) => classes?.find((item) => item.status === 'Active') ?? classes?.[0],
  useTeacherClasses: () => ({
    data: [{ classId: 'class-1', className: '10A1', studentCount: 2, imageUrl: null, status: 'Active', tone: 'blue' }],
    isLoading: false,
  }),
  useClassStudentOptions: (classId: string | undefined) => ({
    data: classId
      ? [
          { studentId: 'student-1', fullName: 'Bảo Khang', email: 'k@example.test', avatarUrl: null },
          { studentId: 'student-2', fullName: 'Minh Anh', email: 'a@example.test', avatarUrl: null },
          { studentId: 'student-3', fullName: 'Hà Vy', email: 'v@example.test', avatarUrl: null },
          { studentId: 'student-4', fullName: 'Tuấn Kiệt', email: 't@example.test', avatarUrl: null },
        ]
      : undefined,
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
    <MemoryRouter initialEntries={['/teacher/learning-path']}>
      <QueryClientProvider client={client}>
        <App>{children}</App>
      </QueryClientProvider>
    </MemoryRouter>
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
  it('lists the paths of the chosen class with progress, lag and stats', async () => {
    renderPage()

    expect(await screen.findByText('Lộ trình nháp')).toBeInTheDocument()
    // The first class is chosen by default, like on the other teacher pages; no "all classes" list.
    expect(screen.getByRole('heading', { name: 'Lộ trình 10A1' })).toBeInTheDocument()
    expect(learningPathApi.listForTeacher).toHaveBeenCalledWith({ classId: 'class-1' })
    expect(screen.getByText('Chậm 3 hoạt động')).toBeInTheDocument()
    expect(screen.getByText('2/10 hoạt động · chặng 1/4')).toBeInTheDocument()
    expect(screen.getByText('2 giờ trước')).toBeInTheDocument()
    // No "Đang ở" column, no refresh button (the list refreshes itself), and the stat cards are the only status filter.
    expect(screen.queryByText('Đang ở')).not.toBeInTheDocument()
    expect(screen.queryByText(/Luyện tập: Luyện Thông hiểu/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Làm mới/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lưu trữ/ })).toBeInTheDocument()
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

  it('asks for students of the chosen class before the create form', async () => {
    renderPage()
    await screen.findByText('Lộ trình nháp')
    fireEvent.click(screen.getByRole('button', { name: /Tạo lộ trình/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Tiếp tục' })).toBeDisabled()
    expect(within(dialog).queryByRole('combobox')).not.toBeInTheDocument()
  })
})

describe('creating paths for several students', () => {
  const lesson = (id: string, strategy: 'REMEDIATE' | 'CONSOLIDATE' | 'EXTEND') => ({
    lessonNodeId: id, name: `Bài ${id}`, chapterName: null, percent: 40, questionCount: 5, recognizePercent: null,
    understandPercent: null, applyPercent: null, strategy, strategyLabel: '', reason: '', textbookSeriesId: 's1',
  })
  const suggestionOf = (studentId: string) => ({
    studentId, subjectId: 'subj', gradeLevel: 'Grade10', learnerTier: 'AVERAGE' as const, learnerTierLabel: 'Trung bình – Khá',
    averageScoreOn10: 6.5, gradedAssignmentCount: 3,
    lessons:
      studentId === 'student-2' ? [lesson('l1', 'REMEDIATE'), lesson('l2', 'EXTEND')]
      : studentId === 'student-3' ? [lesson('l3', 'CONSOLIDATE')]
      : studentId === 'student-4' ? [lesson('l4', 'EXTEND')]
      : [lesson('l9', 'REMEDIATE')],
  })

  it('ticks the students who need work, creates one draft each from their own weak lessons, then publishes them all', async () => {
    vi.mocked(learningPathApi.getSuggestion).mockImplementation(async (_c, studentId) => suggestionOf(studentId))
    vi.mocked(learningPathApi.create).mockImplementation(async (_c, studentId) =>
      detail([], { learningPathId: `path-${studentId}`, studentId, status: 'DRAFT' }))
    vi.mocked(learningPathApi.publish).mockImplementation(async (id) => ({
      path: detail([], { learningPathId: id }), cardActivitiesRefreshed: 0, questionsFromBank: 0, questionsFromAi: 0,
      aiNote: null, warnings: [], droppedActivities: [],
    }))
    renderPage()
    await screen.findByText('Lộ trình nháp')
    fireEvent.click(screen.getByRole('button', { name: /Tạo lộ trình/ }))
    const dialog = await screen.findByRole('dialog')

    // The picker shows each student's level and lessons to improve, and who already has an open path.
    expect(await within(dialog).findByText('Minh Anh')).toBeInTheDocument()
    await waitFor(() => expect(within(dialog).getAllByText('Trung bình – Khá')).toHaveLength(4))
    expect(within(dialog).getByText('Bài l1 · 40%')).toBeInTheDocument()
    // Bảo Khang has a running path and Tuấn Kiệt nothing to improve: neither is picked.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chọn các em cần cải thiện (2)' }))
    expect(within(dialog).getByText('Đã chọn 2 học sinh')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tiếp tục với 2 học sinh' }))

    expect(await screen.findByText('Tạo lộ trình cho 2 học sinh')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo 2 lộ trình nháp' }))
    await waitFor(() => expect(learningPathApi.create).toHaveBeenCalledTimes(2))
    expect(learningPathApi.create).toHaveBeenCalledWith('class-1', 'student-2', expect.objectContaining({ nodeIds: ['l1'], weeks: 4 }))
    expect(learningPathApi.create).toHaveBeenCalledWith('class-1', 'student-3', expect.objectContaining({ nodeIds: ['l3'] }))
    expect(await screen.findByText(/Đã tạo 2 lộ trình nháp/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Công bố tất cả (2)' }))
    await waitFor(() => expect(learningPathApi.publish).toHaveBeenCalledTimes(2))
    expect(learningPathApi.publish).toHaveBeenCalledWith('path-student-2', true)
    expect(await screen.findByText('Đã công bố xong. Học sinh đã nhận thông báo.')).toBeInTheDocument()
  }, 30_000)

  it('opens an advanced path for the strong students: their mastered lessons and the advanced goal', async () => {
    vi.mocked(learningPathApi.getSuggestion).mockImplementation(async (_c, studentId) => suggestionOf(studentId))
    vi.mocked(learningPathApi.create).mockImplementation(async (_c, studentId) =>
      detail([], { learningPathId: `path-${studentId}`, studentId, status: 'DRAFT' }))
    renderPage()
    await screen.findByText('Lộ trình nháp')
    fireEvent.click(screen.getByRole('button', { name: /Tạo lộ trình/ }))
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialog).getAllByText('Trung bình – Khá')).toHaveLength(4))
    // Tuấn Kiệt only has a mastered lesson: he is the one candidate (Minh Anh still has a lesson to fix).
    expect(within(dialog).getByText('Vững 1 bài · có thể nâng cao')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chọn các em khá giỏi (1)' }))
    // With one student the detailed form opens; pick a second student to reach the bulk form instead.
    fireEvent.click(within(dialog).getByText('Hà Vy'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tiếp tục với 2 học sinh' }))

    expect(await screen.findByText(/Mỗi em nhận các bài đã vững để đi xa hơn/)).toBeInTheDocument()
    expect(screen.getByText('Chưa có bài thế mạnh')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo 1 lộ trình nháp' }))
    await waitFor(() =>
      expect(learningPathApi.create).toHaveBeenCalledWith('class-1', 'student-4', expect.objectContaining({ nodeIds: ['l4'], goal: 'ADVANCE' })),
    )
    expect(learningPathApi.create).toHaveBeenCalledTimes(1)
  }, 30_000)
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
