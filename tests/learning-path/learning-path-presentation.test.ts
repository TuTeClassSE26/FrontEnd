import { describe, expect, it } from 'vitest'
import {
  allActivities,
  answeredCount,
  buildQuizSubmission,
  currentActivity,
  formatDelta,
  formatPercent,
  lessonEvidence,
  formatShortDate,
  stageProgress,
  stageState,
  tomorrowIso,
  totalMissing,
  weekdaysText,
} from '@/features/learning-path/utils/learningPathPresentation'
import type { QuizQuestionView } from '@/features/learning-path/types/learningPathApi.types'
import { activity, detail, stage } from './fixtures'

const mcq: QuizQuestionView = {
  id: 'q1', type: 'MCQ', level: 'Recognize', content: '1 + 1 = ?', hints: [],
  options: [{ id: 'o1', content: '2' }, { id: 'o2', content: '3' }],
}
const tf: QuizQuestionView = {
  id: 'q2', type: 'TRUE_FALSE', level: 'Understand', content: 'Xét tính đúng sai', hints: [],
  options: [{ id: 's1', content: 'a' }, { id: 's2', content: 'b' }],
}

describe('learning path presentation helpers', () => {
  it('builds the submit payload for MCQ and TRUE_FALSE', () => {
    const answers = { q1: { selected: ['o1'] }, q2: { statements: { s1: true } } }

    expect(answeredCount([mcq, tf], answers)).toBe(1)
    expect(answeredCount([mcq, tf], { ...answers, q2: { statements: { s1: true, s2: false } } })).toBe(2)
    expect(buildQuizSubmission([mcq, tf], answers)).toEqual({
      answers: [
        { questionId: 'q1', selectedOptionIds: ['o1'] },
        { questionId: 'q2', statements: { s1: true } },
      ],
    })
    expect(buildQuizSubmission([mcq], {})).toEqual({ answers: [{ questionId: 'q1', selectedOptionIds: [] }] })
  })

  it('derives stage state, progress and the current activity', () => {
    const done = stage({ stageId: 'a', activities: [activity({ activityId: 'x', status: 'COMPLETED' }), activity({ activityId: 'y', status: 'SKIPPED', orderIndex: 2 })] })
    const active = stage({ stageId: 'b', activities: [activity({ activityId: 'z', status: 'AVAILABLE', orderIndex: 3, missingItemCount: 2 })] })
    const locked = stage({ stageId: 'c', activities: [activity({ activityId: 'w', status: 'LOCKED', orderIndex: 4, missingItemCount: 1 })] })
    const path = detail([locked, done, active])

    expect([stageState(done), stageState(active), stageState(locked)]).toEqual(['done', 'active', 'locked'])
    expect(stageProgress(done)).toEqual({ done: 2, total: 2 })
    expect(allActivities(path).map((a) => a.activityId)).toEqual(['x', 'y', 'z', 'w'])
    expect(currentActivity(path)?.activityId).toBe('z')
    expect(totalMissing(path)).toBe(3)
  })

  it('formats numbers and dates for Vietnamese UI', () => {
    expect(formatPercent(null)).toBe('—')
    expect(formatPercent(66.666)).toBe('66.7%')
    expect(lessonEvidence(85.71, 14)).toBe('đúng 85.7% · 14 câu')
    // Under 3 questions the planner goes by the student's overall level, so no rate is shown.
    expect(lessonEvidence(100, 1)).toBe('mới 1 câu · theo học lực chung')
    expect(lessonEvidence(null, 0)).toBe('chưa làm câu nào · theo học lực chung')
    expect(formatDelta(12.34)).toBe('+12.3 điểm %')
    expect(formatDelta(-5)).toBe('-5 điểm %')
    expect(formatShortDate('2026-11-16')).toBe('16/11')
    expect(weekdaysText([1, 3, 7])).toBe('T2, T4, CN')
    expect(tomorrowIso(new Date(2026, 11, 31))).toBe('2027-01-01')
  })
})
