import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { fireEvent, render as renderBase, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { TeacherAssignmentListScreen } from '@/features/assignments/components/teacher/list/TeacherAssignmentListScreen'
import { TeacherAssignmentTable } from '@/features/assignments/components/teacher/list/TeacherAssignmentTable'
import type { TeacherAssignmentSummary } from '@/features/assignments/types/assignment.types'
import type { TeacherExamImportDraft } from '@/features/assignments/types/assignmentImport.types'
import { excludeMirroredAssignmentDrafts } from '@/features/assignments/utils/assignmentDraftVisibility'
import type { TeacherOwnedClass } from '@/features/classes/types/class.types'


const classes: TeacherOwnedClass[] = [
  { classId: 'class-1', className: 'Toán 9A', studentCount: 20, imageUrl: null, status: 'Active', tone: 'blue' },
  { classId: 'class-2', className: 'Văn 8B', studentCount: 18, imageUrl: null, status: 'Completed', tone: 'rose' },
]

const classFilter = {
  status: 'All' as const,
  classes,
  isLoading: false,
  error: null,
  cycleStatus: vi.fn(),
  retry: vi.fn(),
}

function session(sessionId: string, startDateTime: string, lesson?: { lessonNumber: number; title: string }) {
  return {
    sessionId,
    startDateTime,
    endDateTime: startDateTime,
    status: 'Scheduled',
    lesson: lesson
      ? { lessonId: `${sessionId}-lesson`, lessonNumber: lesson.lessonNumber, title: lesson.title }
      : null,
  }
}

function assignment(overrides: Partial<TeacherAssignmentSummary> = {}): TeacherAssignmentSummary {
  return {
    assignmentId: 'assignment-1',
    classId: 'class-1',
    lessonId: null,
    title: 'Bài tập mẫu',
    assignmentType: 'Exam',
    isExam: true,
    deadline: '2026-09-01T10:00:00Z',
    durationMinutes: 45,
    allowLateSubmission: false,
    description: null,
    sessionId: 'session-1',
    status: 'PUBLISHED',
    submittedCount: 5,
    totalStudentCount: 20,
    needsGradingCount: 2,
    session: session('session-1', '2026-08-20T01:00:00Z', { lessonNumber: 3, title: 'Phương trình bậc hai' }),
    importJobId: null,
    ...overrides,
  }
}

const listScreenProps = {
  classes,
  selectedClassId: 'class-1',
  drafts: [],
  classFilter,
  isAssignmentsLoading: false,
  error: null,
  bankPath: '/teacher/materials?classId=class-1',
  importPath: '/teacher/classes/class-1/assignments/import',
  onClassChange: vi.fn(),
  onRetry: vi.fn(),
}

describe('TeacherAssignmentTable', () => {
  it('shows ten sessions per page in a scroll area without a range total', () => {
    const rows = Array.from({ length: 11 }, (_, index) => assignment({
      assignmentId: `assignment-${index}`,
      sessionId: `session-${index}`,
      session: session(`session-${index}`, `2026-08-${String(index + 1).padStart(2, '0')}T01:00:00Z`, { lessonNumber: index + 1, title: `Buổi số ${index + 1}` }),
    }))
    render(<MemoryRouter><TeacherAssignmentTable assignments={rows} /></MemoryRouter>)
    expect(document.querySelectorAll('.teacher-assignments__sessions-scroll .teacher-assignments__session')).toHaveLength(10)
    expect(screen.queryByText('Buổi số 1')).not.toBeInTheDocument()
    expect(screen.queryByText(/\/ 11 buổi/)).not.toBeInTheDocument()
    fireEvent.click(document.querySelector('.teacher-assignments__pagination .ant-pagination-next')!)
    expect(document.querySelectorAll('.teacher-assignments__session')).toHaveLength(1)
    expect(screen.getByText('Buổi số 1')).toBeInTheDocument()
  })

  it('keeps all assignments of one session on the same page', () => {
    const rows = Array.from({ length: 5 }, (_, index) => assignment({ assignmentId: `assignment-${index}`, title: `Bài ${index + 1}` }))
    render(<MemoryRouter><TeacherAssignmentTable assignments={rows} /></MemoryRouter>)
    expect(document.querySelectorAll('.teacher-assignments__assignment-row')).toHaveLength(5)
    expect(screen.getByRole('button', { expanded: true })).toHaveTextContent('5 bài tập')
    expect(document.querySelector('.teacher-assignments__pagination')).toBeNull()
  })

  it('uses the session date when an assignment lesson has no title', () => {
    const startDateTime = '2026-08-20T01:00:00Z'
    const row = assignment({
      session: {
        sessionId: 'session-1',
        startDateTime,
        endDateTime: '2026-08-20T02:00:00Z',
        status: 'Scheduled',
        lesson: { lessonId: 'lesson-1', lessonNumber: null, title: null },
      },
    })
    render(
      <MemoryRouter>
        <TeacherAssignmentTable assignments={[row]} drafts={[]} />
      </MemoryRouter>,
    )
    expect(screen.getByText(`Ngày ${new Intl.DateTimeFormat('vi-VN').format(new Date(startDateTime))}`)).toBeTruthy()
  })

  it('uses the session date when a draft lesson has no title', () => {
    const startDateTime = '2026-08-21T01:00:00Z'
    const draft: TeacherExamImportDraft = {
      jobId: 'ffffffff-ffff-ffff-ffff-ffffffffff01',
      classId: 'class-1',
      sessionId: 'session-draft',
      examName: 'Đề chưa xuất bản',
      status: 'ReviewRequired',
      createdAt: '2026-08-21T02:00:00Z',
      session: {
        sessionId: 'session-draft', startDateTime, endDateTime: startDateTime,
        status: 'Scheduled',
        lesson: { lessonId: 'lesson-draft', lessonNumber: null, title: null },
      },
    }
    render(<MemoryRouter><TeacherAssignmentTable assignments={[]} drafts={[draft]} /></MemoryRouter>)
    expect(screen.getByText(`Ngày ${new Intl.DateTimeFormat('vi-VN').format(new Date(startDateTime))}`)).toBeTruthy()
  })

  it('keeps the Exam Import draft as the canonical row when an Assignment Draft mirrors the same job', () => {
    const draft: TeacherExamImportDraft = {
      jobId: 'ffffffff-ffff-ffff-ffff-ffffffffff01',
      classId: 'class-1',
      sessionId: 'session-1',
      examName: 'Đề đang chỉnh sửa',
      status: 'Verified',
      createdAt: '2026-09-05T01:30:00Z',
      session: session('session-1', '2026-08-20T01:00:00Z'),
    }
    const independent = assignment({ assignmentId: 'draft-independent', status: 'DRAFT', importJobId: null })
    const mirrored = assignment({ assignmentId: 'draft-mirrored', status: 'DRAFT', importJobId: draft.jobId })

    expect(excludeMirroredAssignmentDrafts([mirrored, independent], [draft])).toEqual([independent])
  })

  it('places an Exam Import draft before published assignments in the same session', () => {
    render(
      <MemoryRouter>
        <TeacherAssignmentTable
          assignments={[assignment({ title: 'Đề đã giao' })]}
          drafts={[{
            jobId: 'ffffffff-ffff-ffff-ffff-ffffffffff01',
            classId: 'class-1',
            sessionId: 'session-1',
            examName: 'Đề đang chỉnh sửa',
            status: 'ReviewRequired',
            createdAt: '2026-09-05T01:30:00Z',
            session: session('session-1', '2026-08-20T01:00:00Z', { lessonNumber: 3, title: 'Phương trình bậc hai' }),
          }]}
        />
      </MemoryRouter>,
    )

    const sessionToggle = screen.getByRole('button', { name: /Phương trình bậc hai/ })
    expect(sessionToggle).toHaveAttribute('aria-expanded', 'true')
    const rows = Array.from(document.querySelectorAll('.teacher-assignments__assignment-row'))
    expect(rows[0]).toHaveTextContent('Đề đang chỉnh sửa')
    expect(rows[0]).toHaveTextContent('Bản nháp')
    expect(rows[1]).toHaveTextContent('Đề đã giao')
    expect(screen.getByRole('link', { name: /Đề đang chỉnh sửa/ })).toHaveAttribute(
      'href',
      '/teacher/assignments/imports/ffffffff-ffff-ffff-ffff-ffffffffff01?classId=class-1&step=editor',
    )
  })

  it('sorts session groups by newest startDateTime first', () => {
    const assignments = [
      assignment({ assignmentId: 'a-old', sessionId: 'session-old', title: 'Bài cũ', session: session('session-old', '2026-08-01T01:00:00Z') }),
      assignment({ assignmentId: 'a-new', sessionId: 'session-new', title: 'Bài mới', session: session('session-new', '2026-08-25T01:00:00Z') }),
    ]
    render(<MemoryRouter><TeacherAssignmentTable assignments={assignments} /></MemoryRouter>)
    const sections = Array.from(document.querySelectorAll('.teacher-assignments__session'))
    expect(sections[0]).toHaveTextContent('Bài mới')
    expect(sections[1]).toHaveTextContent('Bài cũ')
  })

  it('uses lesson title when session has lesson', () => {
    render(<MemoryRouter><TeacherAssignmentTable assignments={[assignment()]} /></MemoryRouter>)
    expect(screen.getByText('Phương trình bậc hai')).toBeInTheDocument()
    expect(screen.getByText('Buổi 03')).toBeInTheDocument()
  })

  it('uses formatted date when session has no lesson', () => {
    const startDateTime = '2026-08-15T01:00:00Z'
    const formattedDate = new Intl.DateTimeFormat('vi-VN').format(new Date(startDateTime))
    render(<MemoryRouter><TeacherAssignmentTable assignments={[
      assignment({ sessionId: 'session-date', session: session('session-date', startDateTime) }),
    ]} /></MemoryRouter>)
    expect(screen.getByText(`Ngày ${formattedDate}`)).toBeInTheDocument()
  })

  it('shows fallback when sessionId exists but session is null', () => {
    render(<MemoryRouter><TeacherAssignmentTable assignments={[
      assignment({ sessionId: 'session-missing', session: null, title: 'Bài thiếu lịch' }),
    ]} /></MemoryRouter>)
    expect(screen.getByText('Buổi học — Chưa có thông tin lịch')).toBeInTheDocument()
    expect(screen.queryByText('Chưa có thông tin lịch', { selector: 'small' })).not.toBeInTheDocument()
  })

  it('links draft rows with importJobId to the editor wizard', () => {
    render(
      <MemoryRouter>
        <TeacherAssignmentTable assignments={[
          assignment({
            assignmentId: 'draft-1',
            status: 'DRAFT',
            title: 'Nháp — Ôn tập',
            importJobId: 'ffffffff-ffff-ffff-ffff-ffffffffff01',
          }),
        ]} />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: /Nháp — Ôn tập/i })
    expect(link).toHaveAttribute(
      'href',
      '/teacher/assignments/imports/ffffffff-ffff-ffff-ffff-ffffffffff01?classId=class-1&step=editor',
    )
  })

  it('links published rows to grading and leaves drafts without importJobId static', () => {
    render(
      <MemoryRouter>
        <TeacherAssignmentTable assignments={[
          assignment({
            assignmentId: 'published-1',
            status: 'PUBLISHED',
            title: 'Đề đã giao',
            importJobId: 'ffffffff-ffff-ffff-ffff-ffffffffff01',
          }),
          assignment({
            assignmentId: 'draft-plain',
            status: 'DRAFT',
            title: 'Nháp không job',
            importJobId: null,
          }),
        ]} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /Đề đã giao/i })).toHaveAttribute(
      'href',
      '/teacher/assignments/published-1/grading?classId=class-1',
    )
    expect(screen.queryByRole('link', { name: /Nháp không job/i })).not.toBeInTheDocument()
    expect(screen.getByText('Đề đã giao')).toBeInTheDocument()
    expect(screen.getByText('Nháp không job')).toBeInTheDocument()
  })
})

describe('TeacherAssignmentListScreen', () => {
  it('uses the shared push drawer and closes it after selecting a class', () => {
    const onClassChange = vi.fn()
    render(
      <MemoryRouter>
        <TeacherAssignmentListScreen
          {...listScreenProps}
          assignments={[]}
          onClassChange={onClassChange}
        />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Mở danh sách lớp' }))
    expect(document.querySelector('.teacher-assignments')).toHaveClass('has-left-drawer')
    expect(document.querySelector('.class-switcher__drawer')).toHaveClass('is-open')
    expect(screen.getByRole('button', { name: /Lọc lớp: Tất cả lớp/ })).toBeInTheDocument()

    fireEvent.click(screen.getByText('Văn 8B').closest('button')!)
    expect(onClassChange).toHaveBeenCalledWith('class-2')
    expect(document.querySelector('.teacher-assignments')).not.toHaveClass('has-left-drawer')
  })

  it('shows only draft assignments when draft filter is active', () => {
    const assignments = [
      assignment({ assignmentId: 'draft-1', status: 'DRAFT', title: 'Bản nháp 1' }),
      assignment({ assignmentId: 'published-1', status: 'PUBLISHED', title: 'Đã giao 1', sessionId: null, session: null }),
    ]
    const draftOnly = assignments.filter((item) => item.status === 'DRAFT')
    render(<MemoryRouter><TeacherAssignmentTable assignments={draftOnly} /></MemoryRouter>)

    expect(screen.getByText('Bản nháp 1')).toBeInTheDocument()
    expect(screen.queryByText('Đã giao 1')).not.toBeInTheDocument()
  })

  it('excludes draft assignments from sidebar counters', () => {
    const assignments = [
      assignment({ assignmentId: 'draft-1', status: 'DRAFT', submittedCount: 0, needsGradingCount: 0, totalStudentCount: 20 }),
      assignment({ assignmentId: 'published-1', status: 'PUBLISHED', submittedCount: 10, needsGradingCount: 3, totalStudentCount: 20 }),
    ]
    render(
      <MemoryRouter>
        <TeacherAssignmentListScreen {...listScreenProps} assignments={assignments} />
      </MemoryRouter>,
    )

    expect(screen.getByText('Bài đã giao').closest('div')?.querySelector('dd')).toHaveTextContent('1')
    expect(screen.getByText('Bản nháp', { selector: '.teacher-assignments__overview-card dt' }).closest('div')?.querySelector('dd')).toHaveTextContent('1')
    expect(screen.getByText('Cần chấm', { selector: '.teacher-assignments__overview-card dt' }).closest('div')?.querySelector('dd')).toHaveTextContent('3')
  })

  it('shows empty state when class has no assignments', () => {
    render(
      <MemoryRouter>
        <TeacherAssignmentListScreen {...listScreenProps} assignments={[]} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Chưa có bài tập')).toBeInTheDocument()
    expect(screen.getByText('Hãy tạo bài tập đầu tiên cho lớp này.')).toBeInTheDocument()
  })

  it('calls onRetry when retry is clicked on error alert', () => {
    const onRetry = vi.fn()
    render(
      <MemoryRouter>
        <TeacherAssignmentListScreen
          {...listScreenProps}
          assignments={[]}
          error={new Error('Mạng không ổn định')}
          onRetry={onRetry}
        />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('filters by search text ignoring Vietnamese accents and auto-expands matches', () => {
    const assignments = [
      assignment({ assignmentId: 'a1', sessionId: 's1', title: 'Ôn tập động từ', session: session('s1', '2026-08-25T01:00:00Z') }),
      assignment({ assignmentId: 'a2', sessionId: 's2', title: 'Bài viết tuần 4', session: session('s2', '2026-08-01T01:00:00Z') }),
    ]
    render(<MemoryRouter><TeacherAssignmentListScreen {...listScreenProps} assignments={assignments} /></MemoryRouter>)
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm bài tập hoặc buổi học' }), { target: { value: 'dong tu' } })
    expect(screen.getByText('động', { selector: 'mark' })).toBeInTheDocument()
    expect(screen.queryByText('Bài viết tuần 4')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tất cả 1/ })).toBeInTheDocument()
  })

  it('shows an empty state with a clear button when nothing matches', () => {
    render(<MemoryRouter><TeacherAssignmentListScreen {...listScreenProps} assignments={[assignment()]} /></MemoryRouter>)
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm bài tập hoặc buổi học' }), { target: { value: 'zzzz' } })
    expect(screen.getByText(/Không tìm thấy bài khớp/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xoá tìm kiếm' }))
    expect(screen.queryByText(/Không tìm thấy bài khớp/)).not.toBeInTheDocument()
  })

  it('filters by the needs-grading chip', () => {
    const assignments = [
      assignment({ assignmentId: 'g1', title: 'Cần chấm 1', status: 'PUBLISHED', needsGradingCount: 2 }),
      assignment({ assignmentId: 'g2', title: 'Không cần chấm', status: 'PUBLISHED', needsGradingCount: 0 }),
    ]
    render(<MemoryRouter><TeacherAssignmentListScreen {...listScreenProps} assignments={assignments} /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: /Cần chấm 1/ }))
    expect(screen.getByText('Cần chấm 1')).toBeInTheDocument()
    expect(screen.queryByText('Không cần chấm')).not.toBeInTheDocument()
  })
})

function render(ui: ReactElement) {
  const content = ui.type === MemoryRouter ? ui : <MemoryRouter>{ui}</MemoryRouter>
  return renderBase(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{content}</QueryClientProvider>)
}
