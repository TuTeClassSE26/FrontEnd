import { describe, expect, it } from 'vitest'
import type { LearningPathSuggestion } from '@/features/learning-path/types/learningPathApi.types'
import { planBulk, weakLessonIds } from '@/features/learning-path/utils/bulkLearningPath'

const suggestion = (strategies: Array<'REMEDIATE' | 'CONSOLIDATE' | 'EXTEND'>): LearningPathSuggestion => ({
  studentId: 's', subjectId: 'subj', gradeLevel: 'Grade10', learnerTier: 'AVERAGE', learnerTierLabel: '', averageScoreOn10: 6,
  gradedAssignmentCount: 1,
  lessons: strategies.map((strategy, i) => ({
    lessonNodeId: `l${i}`, name: `L${i}`, chapterName: null, percent: 50, questionCount: 3, recognizePercent: null,
    understandPercent: null, applyPercent: null, strategy, strategyLabel: '', reason: '', textbookSeriesId: null,
  })),
})

describe('planBulk', () => {
  const data = new Map<string, LearningPathSuggestion | undefined>([
    ['a', suggestion(['REMEDIATE', 'EXTEND', 'CONSOLIDATE'])],
    ['b', suggestion(['EXTEND'])],
    ['c', undefined],
  ])

  it('gives each student their own lessons to improve and skips who has none or no data', () => {
    expect(weakLessonIds(data.get('a'))).toEqual(['l0', 'l2'])
    expect(planBulk(['a', 'b', 'c'], data, 'WEAK', [], 12)).toEqual([
      { studentId: 'a', nodeIds: ['l0', 'l2'], skip: null },
      { studentId: 'b', nodeIds: [], skip: 'NO_LESSONS' },
      { studentId: 'c', nodeIds: [], skip: 'NO_DATA' },
    ])
  })

  it('uses the common lessons for everyone and checks the schedule (one session per lesson + the final test)', () => {
    expect(planBulk(['b', 'c'], data, 'COMMON', ['x', 'y'], 3).map((p) => p.skip)).toEqual([null, null])
    expect(planBulk(['b'], data, 'COMMON', ['x', 'y', 'z'], 3)[0].skip).toBe('SCHEDULE_TOO_SHORT')
    expect(planBulk(['b'], data, 'COMMON', [], 3)[0].skip).toBe('NO_LESSONS')
  })
})
