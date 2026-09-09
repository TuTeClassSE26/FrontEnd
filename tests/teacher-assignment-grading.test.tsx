import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AssignmentGradingContainer } from '@/features/assignments/components/teacher/grading/AssignmentGradingContainer'

describe('AssignmentGradingContainer', () => {
  it('renders submitted files and grades the selected student in the current session', () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} />)

    expect(screen.getByText('3/10 đã chấm')).toBeInTheDocument()
    expect(screen.getByText('Ảnh bài làm từ điện thoại')).toBeInTheDocument()
    expect(screen.getAllByText('Ảnh 1')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Xem DOCX hỗn hợp/ })).toBeInTheDocument()
    expect(screen.getAllByText('Sai')).toHaveLength(2)
    expect(screen.queryByText('Tự động chấm')).not.toBeInTheDocument()
    expect(screen.queryByText(/Đúng ·/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Trần Bảo Lan'))
    expect(screen.getAllByText('1 điểm')).toHaveLength(2)
    expect(screen.getAllByText('2.5/3 điểm')).toHaveLength(2)
    expect(screen.queryByText('Đã chấm')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Nguyễn Minh Anh'))
    fireEvent.change(document.querySelector('.assignment-grading__score input')!, { target: { value: '3' } })
    fireEvent.click(screen.getByText('Chấm & tiếp theo').closest('button')!)

    expect(screen.getByText('4/10 đã chấm')).toBeInTheDocument()
    expect(screen.getByText('Trần Bảo Lan')).toBeInTheDocument()
  }, 10_000)

  it('filters the list to students needing manual grading', () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cần chấm' }))
    expect(screen.queryByText('Trần Bảo Lan', { selector: '.assignment-grading__student-list strong' })).not.toBeInTheDocument()
    expect(screen.getByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })).toBeInTheDocument()
  })

  it('opens the selected submission thumbnail with score controls', () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} />)

    fireEvent.click(screen.getAllByText('Ảnh 1')[0].closest('button')!)
    expect(screen.getByText('Điểm câu tự luận')).toBeInTheDocument()
    expect(screen.getByText('Lưu')).toBeInTheDocument()
    expect(screen.getAllByText('Ảnh bài làm từ điện thoại')).toHaveLength(2)
    expect(screen.getByRole('button', { name: /Vừa khung/ })).toHaveClass('is-active')
    expect(screen.getByRole('button', { name: /Tẩy/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Xóa ghi chú trang/ })).toBeDisabled()
  })
})
