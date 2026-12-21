import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ScheduleClassSwitcher } from '@/features/schedules/components/calendar/ScheduleClassSwitcher'
import type { MyScheduleClassDto } from '@/features/schedules/types/schedule.types'

const klass = (classId: string, className: string, classStatus: string | null, gradeLevel: string | null): MyScheduleClassDto => ({
  classId,
  className,
  subjectName: 'Toán',
  classStatus,
  gradeLevel,
})

const classes = [
  klass('a', 'Lớp 9A', 'Active', 'Grade9'),
  klass('b', 'Lớp 8B', 'Completed', 'Grade8'),
  klass('c', 'Lớp 7C', 'Cancelled', 'Grade7'),
  klass('d', 'Lớp 6D', null, 'Grade6'),
]

function renderSwitcher(role: 'teacher' | 'student', onSelect = vi.fn(), selectedClassId = '') {
  render(
    <MemoryRouter>
      <ScheduleClassSwitcher
        role={role}
        heading="Lịch"
        subtitle="Phụ đề"
        allDescription="Tất cả"
        emptyMessage="Không có lớp phù hợp với bộ lọc."
        selectedClassId={selectedClassId}
        classes={classes}
        isOpen
        onOpen={() => {}}
        onClose={() => {}}
        onSelect={onSelect}
      />
    </MemoryRouter>,
  )
  return onSelect
}

const shown = () => ['Lớp 9A', 'Lớp 8B', 'Lớp 7C', 'Lớp 6D'].filter((name) => screen.queryByText(name))
const cycle = (label: string) => fireEvent.click(screen.getByRole('button', { name: `Lọc lớp: ${label}` }))

describe('ScheduleClassSwitcher class filter', () => {
  it('teacher: starts on active classes and cycles Active → Completed → Cancelled → All, like the home page', () => {
    renderSwitcher('teacher')
    expect(shown()).toEqual(['Lớp 9A', 'Lớp 6D'])

    cycle('Đang hoạt động')
    expect(shown()).toEqual(['Lớp 8B'])
    cycle('Đã hoàn thành')
    expect(shown()).toEqual(['Lớp 7C'])
    cycle('Đã huỷ')
    expect(shown()).toEqual(['Lớp 9A', 'Lớp 8B', 'Lớp 7C', 'Lớp 6D'])
    cycle('Tất cả lớp')
    expect(shown()).toEqual(['Lớp 9A', 'Lớp 6D'])
  })

  it('student: a cancelled class counts as completed, and there is no cancelled step', () => {
    renderSwitcher('student')
    expect(shown()).toEqual(['Lớp 9A', 'Lớp 6D'])

    cycle('Đang học')
    expect(shown()).toEqual(['Lớp 8B', 'Lớp 7C'])
    cycle('Hoàn thành')
    expect(shown()).toEqual(['Lớp 9A', 'Lớp 8B', 'Lớp 7C', 'Lớp 6D'])
    cycle('Tất cả')
    expect(shown()).toEqual(['Lớp 9A', 'Lớp 6D'])
  })

  it('groups the visible classes by grade and passes the class id (empty for "all") to onSelect', () => {
    const onSelect = renderSwitcher('teacher')
    expect(screen.getByText('Lớp 9')).toBeInTheDocument()
    expect(screen.getByText('Lớp 6')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Lớp 9A'))
    expect(onSelect).toHaveBeenLastCalledWith('a')
    fireEvent.click(screen.getByText('Tất cả'))
    expect(onSelect).toHaveBeenLastCalledWith('')
  })

  it('says so when the filter hides every class', () => {
    render(
      <MemoryRouter>
        <ScheduleClassSwitcher
          role="student"
          heading="Lịch"
          subtitle="Phụ đề"
          allDescription="Tất cả"
          emptyMessage="Không có lớp phù hợp với bộ lọc."
          classes={[klass('a', 'Lớp 9A', 'Active', 'Grade9')]}
          isOpen
          onOpen={() => {}}
          onClose={() => {}}
          onSelect={() => {}}
        />
      </MemoryRouter>,
    )
    cycle('Đang học')
    expect(screen.queryByText('Lớp 9A')).not.toBeInTheDocument()
    expect(screen.getByText('Không có lớp phù hợp với bộ lọc.')).toBeInTheDocument()
  })
})
