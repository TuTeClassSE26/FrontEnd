import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { chartRows, totalsFor, verdictOf } from '@/features/administration/components/AdminBusinessResult'
import { describe, expect, it } from 'vitest'
import {
  AdminTaskQueue, Delta, newUsersByMonth, percentChange,
} from '@/features/administration/components/AdminOverviewParts'

describe('overview helpers', () => {
  it('computes percent change and handles a zero baseline', () => {
    expect(percentChange(150, 100)).toBe(50)
    expect(percentChange(50, 100)).toBe(-50)
    expect(percentChange(0, 0)).toBe(0)
    expect(percentChange(10, 0)).toBeNull()
  })

  it('derives new users per month from the cumulative growth series', () => {
    const growth = [
      { month: '09/2026', teachers: 10, students: 20 },
      { month: '10/2026', teachers: 12, students: 25 },
      { month: '11/2026', teachers: 15, students: 33 },
    ]
    expect(newUsersByMonth(growth)).toEqual({ current: 11, previous: 7 })
  })

  it('shows direction and size of the change', () => {
    render(<Delta current={120} previous={100} />)
    expect(screen.getByText(/20% so với tháng trước/)).toBeInTheDocument()
  })
})

describe('AdminTaskQueue', () => {
  const tasks = [
    { key: 'a', count: 3, title: 'Yêu cầu chờ duyệt', hint: 'hint a', to: '/admin/subjects' },
    { key: 'b', count: 0, title: 'Gói sắp hết hạn', hint: 'hint b', to: '/admin/users?plan=ExpiringSoon' },
  ]

  it('lists only items that need action and links to them', () => {
    render(<MemoryRouter><AdminTaskQueue tasks={tasks} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Yêu cầu chờ duyệt/ })).toHaveAttribute('href', '/admin/subjects')
    expect(screen.queryByText('Gói sắp hết hạn')).not.toBeInTheDocument()
  })

  it('says all clear when nothing is pending', () => {
    render(<MemoryRouter><AdminTaskQueue tasks={tasks.map((t) => ({ ...t, count: 0 }))} /></MemoryRouter>)
    expect(screen.getByText(/Không có việc nào đang chờ/)).toBeInTheDocument()
  })
})

describe('business result', () => {
  const data = {
    revenueChart: [
      { month: '10/2026', revenueVnd: 100, aiCostVnd: 30 },
      { month: '11/2026', revenueVnd: 50, aiCostVnd: 80 },
      { month: '12/2026', revenueVnd: 0, aiCostVnd: 10 },
    ],
    totalRevenueVnd: 400,
    totalAiCostVnd: 200,
  }

  it('sums money in and out for the chosen period', () => {
    expect(totalsFor(data, 'month')).toEqual({ revenue: 0, cost: 10, profit: -10 })
    expect(totalsFor(data, 'quarter')).toEqual({ revenue: 150, cost: 120, profit: 30 })
    expect(totalsFor(data, 'all')).toEqual({ revenue: 400, cost: 200, profit: 200 })
  })

  it('runs the balance from what was earned and spent before the window', () => {
    // lifetime profit is 200 and the 3 months in the window add up to 30, so the balance opens at 170
    expect(chartRows(data).map((r) => r.balance)).toEqual([240, 210, 200])
  })

  it('explains a loss with no revenue in plain words', () => {
    const verdict = verdictOf({ revenue: 0, cost: 3460, profit: -3460 }, 'month')
    expect(verdict.tone).toBe('bad')
    expect(verdict.text).toMatch(/chưa thu được đồng nào/)
  })

  it('reports profit with the AI cost share of revenue', () => {
    const verdict = verdictOf({ revenue: 1000, cost: 250, profit: 750 }, 'half')
    expect(verdict.tone).toBe('good')
    expect(verdict.text).toMatch(/chiếm 25% doanh thu/)
  })

  it('stays neutral when nothing happened', () => {
    expect(verdictOf({ revenue: 0, cost: 0, profit: 0 }, 'month').tone).toBe('neutral')
  })
})
