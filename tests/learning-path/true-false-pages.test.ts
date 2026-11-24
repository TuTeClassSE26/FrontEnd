import { describe, expect, it } from 'vitest'
import type { LearningActivity } from '@/features/learning-path/types/learningPathApi.types'
import { toTrueFalse, trueFalsePages } from '@/features/learning-path/utils/liveExtraGames'

function quiz(questionCount: number): LearningActivity {
  const questions = Array.from({ length: questionCount }, (_, q) => ({
    id: `q${q}`,
    type: 'MCQ',
    level: 'Understand',
    content: `Câu ${q}: điểm nào thuộc đường thẳng $x-y=0$?`,
    options: ['(2;2)', '(1;0)', '(0;1)', '(3;1)'].map((text, o) => ({ id: `q${q}o${o}`, content: text })),
    hints: [],
  }))
  return { activityId: 'a', kind: 'QUIZ', title: 'Quiz', status: 'AVAILABLE', estimatedMinutes: 10, content: { questions } } as unknown as LearningActivity
}

describe('Đúng / Sai pages', () => {
  it('shows the stem once per question and each option as its own row', () => {
    const rows = toTrueFalse(quiz(1)).questions
    expect(rows).toHaveLength(4)
    expect(rows.every((r) => r.group === 'q0' && r.groupTitle?.startsWith('Câu 0'))).toBe(true)
    expect(rows[0].statement).toBe('(2;2)')
  })

  it('packs whole questions into pages of at most 8 rows', () => {
    const rows = toTrueFalse(quiz(8)).questions // 32 rows
    const pages = trueFalsePages(rows)
    expect(pages.map((p) => p.length)).toEqual([8, 8, 8, 8])
    // A question's 4 rows never straddle two pages.
    for (const page of pages) expect(new Set(page.map((r) => r.group)).size).toBe(2)
  })

  it('keeps a question bigger than a page on a page of its own', () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, group: i < 9 ? 'big' : 'small' }))
    expect(trueFalsePages(rows).map((p) => p.length)).toEqual([9, 1])
  })
})
