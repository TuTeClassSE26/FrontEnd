import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ClassMembersModal } from '@/features/enrollments/components/membership/ClassMembersModal'
import { getClassMembers } from '@/features/enrollments/api/membership.api'

vi.mock('@/features/enrollments/api/membership.api', () => ({
  getClassMembers: vi.fn(),
  joinClass: vi.fn(),
  previewJoinClass: vi.fn(),
}))

const mockData = {
  classId: 'class-toan-9a',
  className: 'Toán 9A',
  teacher: {
    teacherId: 'teacher-1',
    userId: 'user-t1',
    fullName: 'Nguyễn Lan',
    avatarUrl: null,
  },
  students: [
    { studentId: 's1', userId: 'u1', fullName: 'Bảo Khang', joinedAt: '2026-08-17T08:00:00Z' },
    { studentId: 's2', userId: 'u2', fullName: 'Đức Anh', joinedAt: '2026-10-24T08:00:00Z' },
    { studentId: 's3', userId: 'u3', fullName: 'Gia Hân', joinedAt: '2026-10-26T08:00:00Z' },
  ],
  totalStudents: 3,
}

function renderModal(props: Partial<Parameters<typeof ClassMembersModal>[0]> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  })
  const Wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return render(
    <ClassMembersModal
      classId="class-toan-9a"
      open={true}
      onClose={vi.fn()}
      {...props}
    />,
    { wrapper: Wrapper }
  )
}

describe('ClassMembersModal', () => {
  beforeEach(() => {
    vi.mocked(getClassMembers).mockReset()
  })

  it('renders class name, teacher card and student list', async () => {
    vi.mocked(getClassMembers).mockResolvedValue(mockData)
    renderModal()

    expect(await screen.findByText('Toán 9A')).toBeInTheDocument()
    expect(screen.getByText('Giáo viên chủ nhiệm')).toBeInTheDocument()
    expect(screen.getByText('Nguyễn Lan')).toBeInTheDocument()
    expect(screen.getByText('NL')).toBeInTheDocument()

    expect(screen.getByText('Bảo Khang')).toBeInTheDocument()
    expect(screen.getByText('BK')).toBeInTheDocument()
    expect(screen.getByText('Đức Anh')).toBeInTheDocument()
    expect(screen.getByText('ĐA')).toBeInTheDocument()
    expect(screen.getByText('Gia Hân')).toBeInTheDocument()
    expect(screen.getByText('GH')).toBeInTheDocument()

    expect(screen.getByText(/Tổng: 3 học sinh/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Thêm học sinh/ })).toBeInTheDocument()
  })

  it('filters student list by search input', async () => {
    vi.mocked(getClassMembers).mockResolvedValue(mockData)
    renderModal()

    await screen.findByText('Bảo Khang')
    const searchInput = screen.getByPlaceholderText('Tìm kiếm học sinh...')

    fireEvent.change(searchInput, { target: { value: 'Bảo' } })
    expect(screen.getByText('Bảo Khang')).toBeInTheDocument()
    expect(screen.queryByText('Đức Anh')).not.toBeInTheDocument()
    expect(screen.queryByText('Gia Hân')).not.toBeInTheDocument()

    fireEvent.change(searchInput, { target: { value: 'Không có ai' } })
    expect(screen.getByText('Không tìm thấy học sinh phù hợp với từ khóa.')).toBeInTheDocument()
  })

  it('calls onAddStudent when provided or opens invite dialog', async () => {
    vi.mocked(getClassMembers).mockResolvedValue(mockData)
    const onAddStudent = vi.fn()
    renderModal({ onAddStudent })

    const addBtn = await screen.findByRole('button', { name: /Thêm học sinh/ })
    fireEvent.click(addBtn)
    expect(onAddStudent).toHaveBeenCalledOnce()
  })
})

