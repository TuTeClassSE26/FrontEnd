import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AssignmentGradingContainer } from '@/features/assignments/components/teacher/grading/AssignmentGradingContainer'

describe('AssignmentGradingContainer', () => {
  it('renders a photo submission and grades the selected student in the current session', () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} />)

    expect(screen.getByText('3/10 đã chấm')).toBeInTheDocument()
    expect(screen.getByAltText('Ảnh bài làm 1')).toBeInTheDocument()
    expect(screen.getAllByText('Sai')).toHaveLength(2)
    expect(screen.queryByText('Tự động chấm')).not.toBeInTheDocument()
    expect(screen.queryByText(/Đúng ·/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Trần Bảo Lan/i }))
    expect(screen.getAllByText('1 điểm')).toHaveLength(2)
    expect(screen.getByText('7/8 điểm')).toBeInTheDocument()
    expect(screen.queryByText('Đã chấm')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Nguyễn Minh Anh/i }))
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: /Chấm & tiếp theo/i }))

    expect(screen.getByText('4/10 đã chấm')).toBeInTheDocument()
    expect(screen.getByText('Trần Bảo Lan')).toBeInTheDocument()
  })

  it('filters the list to students needing manual grading', () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cần chấm' }))
    expect(screen.queryByText('Trần Bảo Lan', { selector: '.assignment-grading__student-list strong' })).not.toBeInTheDocument()
    expect(screen.getByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })).toBeInTheDocument()
  })
})
