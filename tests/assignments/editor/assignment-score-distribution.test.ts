import { describe, expect, it } from 'vitest'
import { assignmentScoreBounds, ASSIGNMENT_MAX_SCORED_QUESTIONS, isAssignmentScoreDistributionValid, normalizeAssignmentScores, redistributeAssignmentScores } from '@/features/assignments/utils/assignmentScoreDistribution'

const items = (scores: number[]) => scores.map((score, index) => ({ questionId: `q-${index + 1}`, orderIndex: index + 1, score }))

describe('assignment score distribution', () => {
  it('normalizes legacy scores to ten with stable largest-remainder rounding', () => {
    const equal = normalizeAssignmentScores(items([1, 1, 1]))
    expect(equal?.map((item) => item.score)).toEqual([3.4, 3.3, 3.3])
    expect(isAssignmentScoreDistributionValid(equal ?? [])).toBe(true)

    const weighted = normalizeAssignmentScores(items([2, 1, 1]))
    expect(weighted?.reduce((sum, item) => sum + item.score, 0)).toBe(10)
    expect((weighted?.[0].score ?? 0) > (weighted?.[1].score ?? 0)).toBe(true)
  })

  it('keeps exactly ten points for one question', () => {
    const result = redistributeAssignmentScores(items([2]), 'q-1', 3)
    expect(result).toEqual(items([10]))
    expect(isAssignmentScoreDistributionValid(result ?? [])).toBe(true)
  })

  it('redistributes remaining score by the existing ratio', () => {
    const result = redistributeAssignmentScores(items([2, 3, 5]), 'q-1', 4)
    expect(result?.map((item) => item.score)).toEqual([4, 2.3, 3.7])
    expect(isAssignmentScoreDistributionValid(result ?? [])).toBe(true)
  })

  it('uses stable order for rounding residual and supports twenty-three questions', () => {
    const result = redistributeAssignmentScores(items(Array.from({ length: 23 }, () => 1)), 'q-1', 1)
    expect(result).toHaveLength(23)
    expect(isAssignmentScoreDistributionValid(result ?? [])).toBe(true)
    expect(result?.slice(1, 3).every((item) => item.score === 0.5)).toBe(true)
  })

  it('supports one hundred questions and rejects more than one hundred', () => {
    expect(assignmentScoreBounds(100)).toEqual({ min: 0.1, max: 0.1 })
    expect(assignmentScoreBounds(ASSIGNMENT_MAX_SCORED_QUESTIONS + 1)).toBeNull()
    expect(redistributeAssignmentScores(items(Array.from({ length: 101 }, () => 0.1)), 'q-1', 0.1)).toBeNull()
  })
})
