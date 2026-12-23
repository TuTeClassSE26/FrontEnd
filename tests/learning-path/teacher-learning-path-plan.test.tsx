import { fireEvent, render, screen, within } from '@testing-library/react'
import { App } from 'antd'
import { describe, expect, it, vi } from 'vitest'
import { groupPlanByWeek, TeacherLearningPathPlan } from '@/features/learning-path/components/teacher/TeacherLearningPathPlan'
import type { LearningStage } from '@/features/learning-path/types/learningPathApi.types'
import { activity, detail, stage } from './fixtures'

function lesson(id: string, title: string, week: number, date: string, activities = [activity({ activityId: `${id}-q` })]): LearningStage {
  return {
    ...stage({ stageId: id, title }),
    sessions: [
      { sessionId: `${id}-s`, orderIndex: 1, weekIndex: week, scheduledDate: date, minutes: 45, title: `Buổi ${title}`, goal: null, activities },
    ],
  }
}

const plan = detail(
  [
    lesson('a', 'Bài A', 1, '2026-11-18', [
      activity({ activityId: 'done', title: 'Thẻ ghi nhớ A', kind: 'FLASHCARD', status: 'COMPLETED', orderIndex: 1 }),
      activity({ activityId: 'now', title: 'Luyện A', status: 'AVAILABLE', orderIndex: 2 }),
    ]),
    lesson('b', 'Bài B', 2, '2026-11-25', [activity({ activityId: 'gap', title: 'Luyện B', missingItemCount: 2, orderIndex: 3 })]),
  ],
  { startDate: '2026-11-18' },
)

describe('groupPlanByWeek', () => {
  it('groups sessions by week with dates, progress and missing questions', () => {
    const weeks = groupPlanByWeek(plan)
    expect(weeks.map((w) => [w.week, w.start, w.end, w.finished, w.activities.length, w.missing, w.hasCurrent])).toEqual([
      [1, '2026-11-18', '2026-11-24', 1, 2, 0, true],
      [2, '2026-11-25', '2026-12-01', 0, 1, 2, false],
    ])
    expect(weeks[1].topics).toEqual(['Bài B'])
  })
})

describe('TeacherLearningPathPlan', () => {
  it('shows every task of the current week (nothing folded away) and switches weeks', () => {
    const onPreview = vi.fn()
    render(
      <App>
        <TeacherLearningPathPlan detail={plan} mode="track" onPreview={onPreview} onEdit={vi.fn()} onQuestions={vi.fn()} />
      </App>,
    )

    expect(screen.getByRole('heading', { name: 'Bài A' })).toBeInTheDocument()
    expect(screen.getByText('Thẻ ghi nhớ A')).toBeInTheDocument()
    expect(screen.getByText('Luyện A')).toBeInTheDocument()
    expect(screen.getByText('Đang mở')).toBeInTheDocument()
    expect(screen.queryByText(/Đã ổn/)).not.toBeInTheDocument()

    const rail = screen.getByRole('navigation', { name: 'Các tuần của lộ trình' })
    expect(within(rail).getByText('Đang học')).toBeInTheDocument()
    fireEvent.click(within(rail).getByText('Tuần 2'))
    expect(screen.getByRole('heading', { name: 'Bài B' })).toBeInTheDocument()
    // Tracking is read only: no edit tools, no "missing" nags.
    expect(screen.queryByRole('button', { name: 'Quản lý câu hỏi' })).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: 'Xem trước' })[0])
    expect(onPreview).toHaveBeenCalledWith(expect.objectContaining({ activityId: 'gap' }))
  })

  it('edit mode locks what the student did and opens the question manager on what is missing', () => {
    const onQuestions = vi.fn()
    render(
      <App>
        <TeacherLearningPathPlan detail={plan} mode="edit" onPreview={vi.fn()} onEdit={vi.fn()} onQuestions={onQuestions} />
      </App>,
    )
    expect(screen.getByText('Đã làm · khoá')).toBeInTheDocument()
    expect(screen.queryByText('Đang mở')).not.toBeInTheDocument()

    const rail = screen.getByRole('navigation', { name: 'Các tuần của lộ trình' })
    fireEvent.click(within(rail).getByText('Tuần 2'))
    fireEvent.click(screen.getByText('Thiếu 2 câu · bổ sung'))
    expect(onQuestions).toHaveBeenCalledWith(expect.objectContaining({ activityId: 'gap' }))
  })
})
