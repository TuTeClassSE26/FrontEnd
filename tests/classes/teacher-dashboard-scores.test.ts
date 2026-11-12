import { describe, expect, it } from 'vitest'
import { averageScoreOn10, scoreBandCounts, scoreOn10 } from '@/features/classes/utils/teacherDashboardScores'

describe('teacher dashboard exam scores', () => {
  it('converts a graded score onto a 10-point scale', () => {
    expect(scoreOn10(4, 8)).toBe(5)
    expect(scoreOn10(5, 0)).toBeNull()
  })

  it('averages only students who already have a score', () => {
    expect(averageScoreOn10(10, [5, null, 10])).toBe(7.5)
    expect(averageScoreOn10(10, [null, undefined])).toBeNull()
  })

  it('counts students in score bands and keeps 10 in the last band', () => {
    expect(scoreBandCounts([0, 1.9, 2, 5.9, 8, 10, 10.4])).toEqual([
      { label: '0–2', count: 2 },
      { label: '2–4', count: 1 },
      { label: '4–6', count: 1 },
      { label: '6–8', count: 0 },
      { label: '8–10', count: 3 },
    ])
  })
})
