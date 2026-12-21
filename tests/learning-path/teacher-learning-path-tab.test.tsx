import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from 'antd'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import { TeacherLearningPathTab } from '@/features/learning-path'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'
import { tomorrowIso } from '@/features/learning-path/utils/learningPathPresentation'
import { activity, detail, stage, summary } from './fixtures'

vi.mock('@/features/learning-path/api/learningPath.api', () => ({
  learningPathApi: {
    listForStudent: vi.fn(),
    getSuggestion: vi.fn(),
    create: vi.fn(),
    getForTeacher: vi.fn(),
    publish: vi.fn(),
    fillQuestions: vi.fn(),
    fillPathFromBank: vi.fn(),
    getReport: vi.fn(),
    remove: vi.fn(),
    saveAsTemplate: vi.fn(),
    listTemplates: vi.fn(),
  },
}))
vi.mock('@/features/curriculum/curriculum.api', () => ({ curriculumApi: { listSeries: vi.fn(), getTree: vi.fn() } }))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

function renderTab() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <App>{children}</App>
    </QueryClientProvider>
  )
  return render(<TeacherLearningPathTab classId="class-1" studentId="student-1" studentName="Bảo Khang" />, { wrapper })
}

const draft = detail(
  [
    stage({
      activities: [
        activity({
          activityId: 'q',
          title: 'Luyện Nhận biết: Bài A',
          requestedItemCount: 6,
          missingItemCount: 2,
          content: {
            questions: [1, 2, 3, 4].map((n) => ({
              id: `q${n}`,
              type: 'MCQ',
              level: 'Recognize' as const,
              content: `Câu ${n}`,
              options: [
                { id: `q${n}-a`, content: `Đáp án ${n}`, isCorrect: true },
                { id: `q${n}-b`, content: 'Sai', isCorrect: false },
              ],
              hints: [],
            })),
          },
        }),
      ],
    }),
  ],
  { status: 'DRAFT', publishedAt: null },
)

beforeEach(() => {
  vi.mocked(learningPathApi.listForStudent).mockResolvedValue([])
  vi.mocked(learningPathApi.getSuggestion).mockResolvedValue({
    studentId: 'student-1',
    subjectId: 'subject-1',
    gradeLevel: 'Grade10',
    learnerTier: 'AVERAGE',
    learnerTierLabel: 'Trung bình – Khá',
    averageScoreOn10: 6,
    gradedAssignmentCount: 3,
    lessons: [
      { lessonNodeId: 'lesson-a', name: 'Bài A', chapterName: 'Chương 2', percent: 20, questionCount: 5, recognizePercent: 20, understandPercent: null, applyPercent: null, strategy: 'REMEDIATE', strategyLabel: 'Lấp lỗ hổng', reason: 'Đạt 20% trên 5 câu' },
      { lessonNodeId: 'lesson-b', name: 'Bài B', chapterName: 'Chương 2', percent: 100, questionCount: 5, recognizePercent: null, understandPercent: null, applyPercent: 100, strategy: 'EXTEND', strategyLabel: 'Nâng cao', reason: 'Đạt 100% trên 5 câu' },
    ],
  })
  vi.mocked(curriculumApi.listSeries).mockResolvedValue([{ textbookSeriesId: 'series-1', code: 'KNTT', name: 'Kết nối tri thức' }])
  vi.mocked(curriculumApi.getTree).mockResolvedValue({
    textbookSeriesId: 'series-1',
    seriesName: 'Kết nối tri thức',
    programLabel: null,
    chapters: [
      {
        nodeId: 'chapter-2',
        name: 'Chương 2. Phương trình',
        sortOrder: 2,
        lessons: [
          { nodeId: 'lesson-a', name: 'Bài A', sortOrder: 1, knowledge: [] },
          { nodeId: 'lesson-b', name: 'Bài B', sortOrder: 2, knowledge: [] },
        ],
      },
    ],
  })
  vi.mocked(learningPathApi.create).mockResolvedValue(draft)
  vi.mocked(learningPathApi.getForTeacher).mockResolvedValue(draft)
  vi.mocked(learningPathApi.publish).mockResolvedValue({
    path: { ...draft, summary: { ...draft.summary, status: 'PUBLISHED' } },
    cardActivitiesRefreshed: 0,
    questionsFromBank: 1,
    questionsFromAi: 0,
    aiNote: 'Chưa sinh bù hết bằng AI: dịch vụ AI đang lỗi',
    warnings: ['"Luyện Nhận biết: Bài A" còn thiếu 1/6 câu'],
    droppedActivities: [],
  })
})

describe('teacher learning path tab', () => {
  it('shows an empty list, then creates a draft from the suggested lessons and publishes it', async () => {
    renderTab()
    expect(await screen.findByText('Bảo Khang chưa có lộ trình nào.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Tạo lộ trình/ }))
    expect(await screen.findByText('Học lực: Trung bình')).toBeInTheDocument()
    expect(await screen.findByText('Bài A')).toBeInTheDocument()
    // The tag says how well the lesson is known; the rate and the number of questions sit next to it.
    expect(screen.getByText('Cần củng cố')).toBeInTheDocument()
    expect(screen.getByText('đúng 20% · 5 câu')).toBeInTheDocument()

    // The lessons to improve (from the assessment page) are ticked as soon as the form opens.
    const create = screen.getByRole('button', { name: 'Tạo lộ trình nháp' })
    await waitFor(() => expect(create).toBeEnabled())
    // The lessons to improve are ticked without an extra notice box, and there is no "strong lessons" button.
    expect(screen.queryByText(/Đã tự chọn/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /thế mạnh/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Chọn các bài cần cải thiện (1)' }))
    fireEvent.click(create)

    await waitFor(() =>
      expect(learningPathApi.create).toHaveBeenCalledWith('class-1', 'student-1', {
        title: null,
        nodeIds: ['lesson-a'],
        goal: 'AUTO',
        startDate: tomorrowIso(),
        weeks: 4,
        weekdays: [2, 4, 6],
        // A new path starts at 15 minutes per study day.
        sessionMinutes: 15,
        includePreTest: true,
      }),
    )

    // A new draft with gaps opens in the step-by-step review; "Để sau" goes straight to the plan.
    expect(await screen.findByText('Rà soát lộ trình')).toBeInTheDocument()
    expect(screen.getByText('2 câu hỏi còn thiếu')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Để sau' }))

    // There is no "Bổ sung nội dung" menu on a draft any more.
    await screen.findByRole('button', { name: /Công bố cho học sinh/ })
    expect(screen.queryByRole('button', { name: /Bổ sung nội dung/ })).not.toBeInTheDocument()
    expect(screen.getByText('4/6 câu')).toBeInTheDocument()

    // A short quiz no longer blocks: the checklist explains that publishing fills it, then shows what it did.
    fireEvent.click(screen.getByRole('button', { name: /Công bố cho học sinh/ }))
    expect(await screen.findByText('Kiểm tra trước khi công bố')).toBeInTheDocument()
    // The teacher may also publish right away with the questions the path has (no bank / AI top-up).
    expect(screen.getByRole('button', { name: 'Công bố với câu hiện có' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tự bổ sung và công bố' }))
    await waitFor(() => expect(learningPathApi.publish).toHaveBeenCalledWith('path-1', true))
    expect(await screen.findByText('Đã công bố lộ trình')).toBeInTheDocument()
    expect(screen.getByText('Trước khi giao, hệ thống đã bổ sung 1 câu từ kho đề.')).toBeInTheDocument()
    expect(screen.getByText('Chưa sinh bù hết bằng AI: dịch vụ AI đang lỗi')).toBeInTheDocument()
    expect(screen.getByText('"Luyện Nhận biết: Bài A" còn thiếu 1/6 câu')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Công bố cho học sinh/ })).not.toBeInTheDocument()
    // The whole create → checklist → publish → result flow runs ~20 s when the full suite loads the machine.
  }, 40_000)

  it('warns when the schedule cannot hold the chosen lessons', async () => {
    renderTab()
    fireEvent.click(await screen.findByRole('button', { name: /Tạo lộ trình/ }))
    await screen.findByText('Bài A')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo lộ trình nháp' })).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Số tuần'), { target: { value: '1' } })
    const weekdays = screen.getByText('Học vào các ngày').parentElement!
    fireEvent.click(within(weekdays).getByLabelText('T3'))
    fireEvent.click(within(weekdays).getByLabelText('T5'))
    fireEvent.click(within(weekdays).getByLabelText('T7'))

    expect(await screen.findByText(/Lịch chưa đủ buổi/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tạo lộ trình nháp' })).toBeDisabled()
  })

  it('lists empty tests before publishing but lets the teacher publish, then shows what was dropped', async () => {
    const incomplete = detail(
      [stage({ activities: [activity({ activityId: 'final', kind: 'FINAL_TEST', title: 'Bài kiểm tra tổng kết', requestedItemCount: 16, missingItemCount: 16 })] })],
      { status: 'DRAFT', publishedAt: null },
    )
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'DRAFT', title: 'Lộ trình thiếu câu' })])
    vi.mocked(learningPathApi.getForTeacher).mockResolvedValue(incomplete)
    vi.mocked(learningPathApi.publish).mockResolvedValue({
      path: { ...incomplete, summary: { ...incomplete.summary, status: 'PUBLISHED' } },
      cardActivitiesRefreshed: 0,
      questionsFromBank: 0,
      questionsFromAi: 0,
      aiNote: null,
      warnings: [],
      droppedActivities: ['Bài kiểm tra tổng kết'],
    })
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình thiếu câu/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Để sau' }))
    expect(await screen.findByText(/1 nhiệm vụ còn thiếu câu hỏi/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Công bố cho học sinh/ }))
    expect(await screen.findByText('Kiểm tra trước khi công bố')).toBeInTheDocument()
    // Gaps are grouped by lesson / test, with how many questions each group lacks.
    const checklist = screen.getByText('Kiểm tra trước khi công bố').closest('.ant-modal') as HTMLElement
    expect(within(checklist).getByRole('region', { name: 'Phương trình bậc hai' })).toHaveTextContent('1 nhiệm vụ · thiếu 16 câu')
    expect(screen.getByText(/chưa có câu hỏi/)).toBeInTheDocument()
    // Publish as is: no bank / AI top-up, short tasks go out short.
    fireEvent.click(screen.getByRole('button', { name: 'Công bố với câu hiện có' }))
    await waitFor(() => expect(learningPathApi.publish).toHaveBeenCalledWith(expect.any(String), false))
    expect(await screen.findByText('Đã bỏ 1 nhiệm vụ không có nội dung')).toBeInTheDocument()
  })

  it('opens an existing path from the list and shows API errors from AI', async () => {
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'DRAFT', title: 'Lộ trình cũ' })])
    vi.mocked(learningPathApi.fillPathFromBank).mockResolvedValue({ path: draft, itemsAdded: 0, stillMissing: 2 })
    vi.mocked(learningPathApi.fillQuestions).mockRejectedValue(new Error('AI đang bận'))
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình cũ/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Lấy từ kho đề' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo bằng AI và tiếp tục' }))
    expect(await screen.findByText('AI đang bận')).toBeInTheDocument()
  })

  it('reviews a draft step by step: bank first, then AI for what the bank lacks, then the overview', async () => {
    const filled = {
      ...draft,
      stages: draft.stages.map((st) => ({
        ...st,
        sessions: st.sessions.map((se) => ({ ...se, activities: se.activities.map((a) => ({ ...a, missingItemCount: 0 })) })),
      })),
    }
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'DRAFT', title: 'Lộ trình cần rà soát' })])
    vi.mocked(learningPathApi.fillPathFromBank).mockResolvedValue({ path: draft, itemsAdded: 1, stillMissing: 1 })
    vi.mocked(learningPathApi.fillQuestions).mockResolvedValue({ path: filled, itemsAdded: 1, itemsRejected: 0 })
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình cần rà soát/ }))
    // The bank is the default; the teacher is told when it cannot cover everything.
    expect(await screen.findByText('2 câu hỏi còn thiếu')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Lấy từ kho đề/ })).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Lấy từ kho đề' }))
    await waitFor(() => expect(learningPathApi.fillPathFromBank).toHaveBeenCalledWith('path-1'))
    expect(await screen.findByText('Kho đề chưa đủ câu')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Để AI tạo bù/ })).toBeChecked()

    fireEvent.click(screen.getByRole('button', { name: 'Tạo bằng AI và tiếp tục' }))
    await waitFor(() => expect(learningPathApi.fillQuestions).toHaveBeenCalledWith('path-1'))
    expect(await screen.findByText('Lộ trình đã sẵn sàng')).toBeInTheDocument()
    expect(screen.getByText('Lấy 1 câu từ kho đề, AI tạo 1 câu')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xem tổng quan lộ trình' }))
    expect(await screen.findByRole('button', { name: /Công bố cho học sinh/ })).toBeInTheDocument()
    // Fixed gaps leave no warning and no review prompt behind.
    expect(screen.queryByRole('button', { name: /Rà soát/ })).not.toBeInTheDocument()
  })

  it('does not open the review for a running path until the teacher edits it, then offers it from one chip', async () => {
    const running = { ...draft, summary: { ...draft.summary, status: 'PUBLISHED' as const, publishedAt: '2026-11-14T01:00:00Z' } }
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'PUBLISHED', title: 'Lộ trình đang chạy' })])
    vi.mocked(learningPathApi.getForTeacher).mockResolvedValue(running)
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình đang chạy/ }))
    expect(await screen.findByRole('radio', { name: /Chỉnh sửa/ })).toBeInTheDocument()
    expect(screen.queryByText('Rà soát lộ trình')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Bổ sung nội dung/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /Chỉnh sửa/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Rà soát/ }))
    expect(await screen.findByText('Rà soát lộ trình')).toBeInTheDocument()
    // One step only, so there is no "Bước 1 / 1" counter.
    expect(screen.queryByText(/Bước 1 \/ 1/)).not.toBeInTheDocument()
  })

  it('deletes a draft from the more menu, after a confirmation', async () => {
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'DRAFT', title: 'Lộ trình cần xoá' })])
    vi.mocked(learningPathApi.remove).mockResolvedValue(undefined)
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình cần xoá/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Để sau' }))
    // Delete sits in the "⋮" menu, apart from the everyday actions.
    fireEvent.click(await screen.findByRole('button', { name: 'Thao tác khác' }))
    fireEvent.click(await screen.findByText('Xoá lộ trình'))
    expect(await screen.findByText('Xoá lộ trình?')).toBeInTheDocument()
    expect(learningPathApi.remove).not.toHaveBeenCalled()
    const dialog = screen.getByText('Xoá lộ trình?').closest('.ant-modal') as HTMLElement
    fireEvent.click(within(dialog).getByRole('button', { name: /Xoá/ }))
    await waitFor(() => expect(learningPathApi.remove).toHaveBeenCalledWith('path-1'))
  })

  it('saves a path to the template library and lists the templates from the more menu', async () => {
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'DRAFT', title: 'Lộ trình đã giao' })])
    vi.mocked(learningPathApi.saveAsTemplate).mockResolvedValue({} as never)
    vi.mocked(learningPathApi.listTemplates).mockResolvedValue([])
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình đã giao/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Để sau' }))
    // No loose archive button any more: hide, template and delete all live in the "⋮" menu.
    expect(screen.queryByRole('button', { name: /Lưu trữ/ })).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Thao tác khác' }))
    fireEvent.click(screen.getByText('Lưu vào kho mẫu'))
    fireEvent.click(await screen.findByRole('button', { name: 'Lưu vào kho' }))
    await waitFor(() => expect(learningPathApi.saveAsTemplate).toHaveBeenCalledWith('path-1', { name: expect.any(String) }))

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác khác' }))
    fireEvent.click(await screen.findByText('Kho lộ trình mẫu'))
    await waitFor(() => expect(learningPathApi.listTemplates).toHaveBeenCalledWith('class-1'))
    expect(await screen.findByText(/Chưa có lộ trình mẫu/)).toBeInTheDocument()
  }, 40_000)

  it('lets the teacher skip the missing questions and says what is still short', async () => {
    vi.mocked(learningPathApi.listForStudent).mockResolvedValue([summary({ status: 'DRAFT', title: 'Lộ trình bỏ qua' })])
    renderTab()

    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình bỏ qua/ }))
    fireEvent.click(await screen.findByRole('radio', { name: /Bỏ qua/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua và tiếp tục' }))
    expect(await screen.findByText('Giữ nguyên · thiếu 2 câu')).toBeInTheDocument()
    expect(learningPathApi.fillPathFromBank).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Xem tổng quan lộ trình' }))
    // What was skipped stays visible, with the way back to the review.
    expect(await screen.findByText(/1 nhiệm vụ còn thiếu câu hỏi/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Rà soát/ })).toBeInTheDocument()
  })
})
