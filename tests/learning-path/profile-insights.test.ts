import { describe, expect, it } from 'vitest'
import {
  MIN_SAMPLE,
  chapterTally,
  insightsFor,
  pctOf,
  toneOf,
  trendOf,
} from '@/features/learning-path/data/learningPathProfileInsights'

describe('profile insights evidence rules', () => {
  it('derives the percentage only from correct / answered questions', () => {
    expect(pctOf({ correct: 7, total: 12 })).toBe(58)
    expect(pctOf({ correct: 0, total: 0 })).toBe(0)
  })

  it('refuses to judge a topic with too few answered questions', () => {
    expect(toneOf({ correct: 0, total: MIN_SAMPLE - 1 })).toBe('unknown')
    expect(toneOf({ correct: 2, total: MIN_SAMPLE })).toBe('low')
  })

  it('uses 55% and 70% as the only level boundaries', () => {
    expect(toneOf({ correct: 54, total: 100 })).toBe('low')
    expect(toneOf({ correct: 55, total: 100 })).toBe('mid')
    expect(toneOf({ correct: 69, total: 100 })).toBe('mid')
    expect(toneOf({ correct: 70, total: 100 })).toBe('high')
  })

  it('weights a chapter by its questions instead of averaging topic percentages', () => {
    const insights = insightsFor('Nguyễn Minh Anh', { attention: '', score: 6.5, mastery: 65 }, [])
    const chapter = chapterTally(['Hàm số', 'Đồ thị', 'Hàm số bậc hai', 'Parabol'], insights)
    expect(chapter).toEqual({ correct: 27, total: 51 })
    expect(pctOf(chapter)).toBe(53)
  })

  it('shows a trend only when the recent and earlier attempts both have enough questions and differ clearly', () => {
    const insights = insightsFor('Nguyễn Minh Anh', { attention: '', score: 6.5, mastery: 65 }, [])
    expect(trendOf(insights.topics['Đồ thị'])).toBe('down')
    expect(trendOf(insights.topics['Hàm số'])).toBe('up')
    expect(trendOf(insights.topics['Giải hệ phương trình bậc nhất'])).toBe('flat')
    expect(trendOf({ correct: 3, total: 3, recent: { correct: 1, total: 1 } })).toBeNull()
  })
})
