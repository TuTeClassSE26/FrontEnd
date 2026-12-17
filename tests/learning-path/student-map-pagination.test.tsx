import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StudentLearningPathMap } from '@/features/learning-path/components/student/StudentLearningPathMap'
import type { StudentLearningStage } from '@/features/learning-path/types/studentLearningPath.types'
import {
  clampPage,
  pageCount,
  pageOfIndex,
  pageRangeLabel,
  pageSlice,
} from '@/features/learning-path/utils/pagination'

function stages(count: number): StudentLearningStage[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    weekLabel: `Chặng ${i + 1}`,
    title: `Bài ${i + 1}`,
    dateRange: '',
    variant: i === 0 ? 'active' : 'locked',
    hasTopCheckBadge: false,
    statusFooterText: 'Chưa mở',
    completedCount: 0,
    totalCount: 3,
    tasks: [],
  })) as unknown as StudentLearningStage[]
}

describe('pagination util', () => {
  it('splits items into pages of four', () => {
    expect(pageCount(0)).toBe(1)
    expect(pageCount(4)).toBe(1)
    expect(pageCount(5)).toBe(2)
    expect(pageCount(20)).toBe(5)
    expect(pageOfIndex(-1, 9)).toBe(0)
    expect(pageOfIndex(4, 9)).toBe(1)
    expect(pageOfIndex(8, 9)).toBe(2)
    expect(clampPage(9, 9)).toBe(2)
    expect(pageSlice([1, 2, 3, 4, 5, 6, 7, 8, 9], 2)).toEqual([9])
    expect(pageRangeLabel(9, 1)).toBe('5–8')
    expect(pageRangeLabel(9, 2)).toBe('9')
  })
})

describe('StudentLearningPathMap with more than 4 stages', () => {
  afterEach(cleanup)

  const renderMap = (count: number, selectedStageId = 1) =>
    render(
      <StudentLearningPathMap
        stages={stages(count)}
        selectedStageId={selectedStageId}
        chestUnlocked={false}
        onSelectStage={vi.fn()}
        onOpenChest={vi.fn()}
      />,
    )

  it('shows no pager and the chest for 4 stages', () => {
    renderMap(4)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Rương báu/ })).toBeInTheDocument()
  })

  it('pages 9 stages as 4 + 4 + 1, with the chest only on the last page', () => {
    renderMap(9)
    expect(screen.getByRole('button', { name: /Chặng 4: Bài 4/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chặng 5:/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Rương báu/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Chặng tiếp theo' }))
    expect(screen.getByRole('button', { name: /Chặng 5: Bài 5/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chặng 1:/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Trang 2\/3/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sang đảo tiếp theo' }))
    expect(screen.getByRole('button', { name: /Chặng 9: Bài 9/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Rương báu/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Chặng tiếp theo' })).toBeDisabled()
  })

  it('opens on the page of the selected stage', () => {
    renderMap(9, 6)
    expect(screen.getByRole('button', { name: /Chặng 6: Bài 6/ })).toBeInTheDocument()
    expect(screen.getByText(/Trang 2\/3/)).toBeInTheDocument()
  })
})
