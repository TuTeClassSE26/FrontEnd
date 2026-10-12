import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useClassStudents } from '@/features/classes/hooks/useClassStudents'
import { useTeacherClasses } from '@/features/classes/hooks/useTeacherClasses'
import { useTeacherClassFilter } from '@/features/classes/hooks/useTeacherClassFilter'
import { teacherStudentListApi } from '@/features/classes/api/classStudents.api'
import type { TeacherOwnedClass } from '@/features/classes'

vi.mock('@/features/classes/hooks/useTeacherClasses', () => ({ useTeacherClasses: vi.fn() }))
vi.mock('@/features/classes/hooks/useTeacherClassFilter', () => ({ useTeacherClassFilter: vi.fn() }))
vi.mock('@/features/classes/api/classStudents.api', () => ({
  teacherStudentListApi: {
    getStudents: vi.fn(),
    getStudentDetail: vi.fn(),
    changeClass: vi.fn(),
    removeStudent: vi.fn(),
  },
}))

const classes: TeacherOwnedClass[] = [
  { classId: 'class-1', className: 'Lớp 1', studentCount: 1, imageUrl: null, status: 'Active', tone: 'blue' },
  { classId: 'class-2', className: 'Lớp 2', studentCount: 1, imageUrl: null, status: 'Active', tone: 'amber' },
]

function Probe() {
  const flow = useClassStudents()
  const location = useLocation()
  return <>
    <output data-testid="search">{location.search}</output>
    <output data-testid="drawer">{String(flow.isClassDrawerOpen)}</output>
    <output data-testid="detail">{flow.selectedStudentId ?? ''}</output>
    <button type="button" onClick={flow.openClassDrawer}>Mở danh sách lớp</button>
    <button type="button" onClick={() => flow.openStudentDetail('student-1')}>Mở học viên</button>
    <button type="button" onClick={() => flow.selectClass('class-2')}>Chọn lớp 2</button>
  </>
}

describe('teacher student class selection', () => {
  beforeEach(() => {
    vi.mocked(useTeacherClasses).mockReturnValue({
      data: classes,
      isLoading: false,
      isFetching: false,
      error: null,
    } as unknown as ReturnType<typeof useTeacherClasses>)
    vi.mocked(useTeacherClassFilter).mockReturnValue({
      status: 'All',
      classes,
      isLoading: false,
      error: null,
      cycleStatus: vi.fn(),
      retry: vi.fn(),
    })
    vi.mocked(teacherStudentListApi.getStudents).mockResolvedValue({
      classId: 'class-1',
      className: 'Lớp 1',
      summary: {
        totalStudents: 0,
        activeCount: 0,
        inactiveCount: 0,
        avgAttendance: { available: false },
        avgScore: { available: false },
      },
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
    })
    vi.mocked(teacherStudentListApi.getStudentDetail).mockResolvedValue(undefined as never)
  })

  it('keeps only the new classId, closes the drawer and reloads the new class without stale filters', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/classes/students?classId=class-1&q=An&status=Active&page=3']}>
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    )

    render(<Probe />, { wrapper: Wrapper })
    fireEvent.click(screen.getByRole('button', { name: 'Mở danh sách lớp' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mở học viên' }))
    expect(screen.getByTestId('drawer')).toHaveTextContent('true')
    expect(screen.getByTestId('detail')).toHaveTextContent('student-1')

    act(() => fireEvent.click(screen.getByRole('button', { name: 'Chọn lớp 2' })))

    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent('?classId=class-2'))
    expect(screen.getByTestId('drawer')).toHaveTextContent('false')
    expect(screen.getByTestId('detail')).toBeEmptyDOMElement()
    await waitFor(() => expect(teacherStudentListApi.getStudents).toHaveBeenLastCalledWith({
      classId: 'class-2',
      q: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    }))
  })
})
