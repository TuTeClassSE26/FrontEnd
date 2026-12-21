import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ClassGradeTree } from '@/shared/components/ClassSwitcher/ClassGradeTree'
import { gradeLabel, groupClassesByGrade } from '@/shared/utils/classGrade'

const cls = (classId: string, className: string, gradeLevel?: string) => ({ classId, className, gradeLevel })

describe('grade grouping', () => {
  it('labels grades in Vietnamese', () => {
    expect(gradeLabel('Grade9')).toBe('Lớp 9')
    expect(gradeLabel('College')).toBe('Cao đẳng')
    expect(gradeLabel('University')).toBe('Đại học')
    expect(gradeLabel(undefined)).toBe('Khác')
  })

  it('orders grades ascending, puts unknown last and sorts classes by name', () => {
    const groups = groupClassesByGrade([
      cls('a', 'Văn 9B', 'Grade9'),
      cls('b', 'Toán 6A', 'Grade6'),
      cls('c', 'Toán 9A', 'Grade9'),
      cls('d', 'Khác 1'),
      cls('e', 'Đại học 1', 'University'),
    ])
    expect(groups.map((g) => g.label)).toEqual(['Lớp 6', 'Lớp 9', 'Đại học', 'Khác'])
    expect(groups[1].classes.map((c) => c.className)).toEqual(['Toán 9A', 'Văn 9B'])
  })
})

describe('ClassGradeTree', () => {
  const classes = [cls('a', 'Toán 9A', 'Grade9'), cls('b', 'Toán 10A', 'Grade10')]
  const toItem = (c: { classId: string; className: string }) => ({ id: c.classId, name: c.className, tone: 'blue' as const })

  it('shows every grade open with its class count and selects a class', () => {
    const onSelect = vi.fn()
    render(<ClassGradeTree classes={classes} selectedId="a" toItem={toItem} onSelect={onSelect} />)

    expect(screen.getByRole('button', { name: /Lớp 9/ })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /Lớp 10/ })).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Toán 10A/ }))
    expect(onSelect).toHaveBeenCalledWith('b')
  })

  it('does not offer a term level', () => {
    render(<ClassGradeTree classes={classes} selectedId="a" toItem={toItem} onSelect={vi.fn()} />)
    expect(screen.queryByText(/kỳ/i)).toBeNull()
  })

  it('collapses a grade on click', () => {
    render(<ClassGradeTree classes={classes} selectedId="a" toItem={toItem} onSelect={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Lớp 9/ }))
    expect(screen.queryByRole('button', { name: /Toán 9A/ })).toBeNull()
  })
})
