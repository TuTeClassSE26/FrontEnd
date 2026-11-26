import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import TeacherDashboardPage from '@/features/classes/pages/TeacherDashboardPage'

const query = (overrides: Record<string, unknown> = {}) => ({
  data: [],
  isLoading: false,
  isError: false,
  isSuccess: true,
  refetch: vi.fn(),
  ...overrides,
})

const row = (classId: string, className: string, issues: { pending?: number; grading?: number }) => ({
  classId,
  className,
  studentCount: 10,
  pendingCount: issues.pending ?? 0,
  tuitionCollected: 0,
  tuitionIssueCount: 0,
  gradingCount: issues.grading ?? 0,
  gradingLoading: false,
  gradingError: false,
})

vi.mock('@/features/classes/hooks/useTeacherDashboard', () => ({
  useTeacherDashboard: () => ({
    classes: query(),
    tuition: query(),
    calendar: query({ data: { sessions: [] } }),
    rows: [
      row('c-1', 'Toán 9A', { grading: 4 }),
      row('c-2', 'Lý 8B', { pending: 1 }),
      row('c-3', 'Hóa 10', {}),
    ],
    sessions: [{ sessionId: 's-1', className: 'Toán 9A', when: '27 Thứ Năm · 07:00–08:30', place: 'Phòng A' }],
    classCount: 3,
    studentCount: 30,
    pendingCount: 1,
    collectedTotal: 0,
    tuitionIssueCount: 0,
    gradingCount: 4,
    assignmentsError: false,
    assignmentsLoading: false,
  }),
}))

vi.mock('@/features/classes/components/dashboard/TeacherSessionStatsPanel', () => ({
  TeacherSessionStatsPanel: () => <div>Session stats panel</div>,
}))

vi.mock('@/features/tuition', () => ({
  money: (value: number) => `${value}đ`,
  TuitionRevenueChart: ({ title }: { title: string }) => <div>{title}</div>,
}))

vi.mock('@/shared/layouts/TeacherLayout/useOpenTeacherClassId', () => ({
  useOpenTeacherClassId: () => null,
}))

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.search}</output>
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/teacher/dashboard" element={<><TeacherDashboardPage /><LocationProbe /></>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('teacher dashboard sections', () => {
  it('opens on the overview with stat cards that are not links', () => {
    renderAt('/teacher/dashboard')

    expect(screen.getByRole('heading', { level: 1, name: 'Tổng quan' })).toBeInTheDocument()
    const card = screen.getByText('Tổng sĩ số').closest('.teacher-dashboard-stat') as HTMLElement
    expect(card.tagName).toBe('ARTICLE')
    expect(card.closest('a')).toBeNull()
    expect(screen.getByText('Lịch tuần này')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '4 bài chờ chấm' })).toBeInTheDocument()
  })

  it('switches sections from the sidebar and keeps the choice in the URL', () => {
    renderAt('/teacher/dashboard')
    const sidebar = screen.getByRole('complementary', { name: 'Mục của dashboard' })

    fireEvent.click(within(sidebar).getByRole('button', { name: /Học phí/ }))
    expect(screen.getByText('Doanh thu đã thu')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/teacher/dashboard?section=tuition')

    fireEvent.click(within(sidebar).getByRole('button', { name: /Lớp & buổi học/ }))
    expect(screen.getByText('Session stats panel')).toBeInTheDocument()

    fireEvent.click(within(sidebar).getByRole('button', { name: /Tổng quan/ }))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/teacher\/dashboard$/)
  })

  it('shows the task count badge and only classes with pending work by default', () => {
    renderAt('/teacher/dashboard?section=tasks')

    expect(screen.getByLabelText('2 lớp có việc cần xử lý')).toHaveTextContent('2')
    expect(screen.getByRole('heading', { level: 1, name: 'Việc cần xử lý' })).toBeInTheDocument()
    expect(screen.getByText('Toán 9A')).toBeInTheDocument()
    expect(screen.getByText('Lý 8B')).toBeInTheDocument()
    expect(screen.queryByText('Hóa 10')).not.toBeInTheDocument()
  })

  it('falls back to the overview for an unknown section', () => {
    renderAt('/teacher/dashboard?section=unknown')

    expect(screen.getByRole('heading', { level: 1, name: 'Tổng quan' })).toBeInTheDocument()
  })
})
