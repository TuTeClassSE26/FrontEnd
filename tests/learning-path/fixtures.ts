import type {
  LearningActivity,
  LearningPathDetail,
  LearningPathSummary,
  LearningStage,
} from '@/features/learning-path/types/learningPathApi.types'

export function summary(overrides: Partial<LearningPathSummary> = {}): LearningPathSummary {
  return {
    learningPathId: 'path-1',
    classId: 'class-1',
    studentId: 'student-1',
    title: 'Lộ trình Toán: Phương trình bậc hai',
    status: 'PUBLISHED',
    goal: 'AUTO',
    learnerTier: 'AVERAGE',
    learnerTierLabel: 'Trung bình – Khá',
    startDate: '2026-11-16',
    endDate: '2026-12-11',
    weeks: 4,
    weekdays: [2, 4, 6],
    sessionMinutes: 45,
    completedActivities: 0,
    totalActivities: 3,
    progressPercent: 0,
    earnedXp: 0,
    aiEnriched: false,
    hasPreTest: true,
    createdAt: '2026-11-14T00:00:00Z',
    publishedAt: '2026-11-14T01:00:00Z',
    ...overrides,
  }
}

export function activity(overrides: Partial<LearningActivity> = {}): LearningActivity {
  return {
    activityId: 'act-1',
    orderIndex: 1,
    kind: 'QUIZ',
    title: 'Luyện tập',
    instructions: null,
    targetLevel: null,
    estimatedMinutes: 15,
    requestedItemCount: 2,
    missingItemCount: 0,
    passThresholdPercent: 0,
    maxAttempts: 1,
    hintsAllowed: 0,
    canTestOut: false,
    xpReward: 20,
    contentSource: 'BANK',
    status: 'LOCKED',
    attemptCount: 0,
    bestScorePercent: null,
    lastScorePercent: null,
    passed: null,
    completedAt: null,
    content: {},
    ...overrides,
  }
}

export function stage(overrides: Partial<LearningStage> & { activities?: LearningActivity[] } = {}): LearningStage {
  const { activities = [], ...rest } = overrides
  return {
    stageId: 'stage-1',
    orderIndex: 1,
    curriculumNodeId: 'lesson-a',
    title: 'Phương trình bậc hai',
    chapterName: 'Chương 2',
    strategy: 'REMEDIATE',
    strategyLabel: 'Lấp lỗ hổng',
    baselinePercent: 20,
    baselineQuestionCount: 5,
    strategyReason: 'Đạt 20% trên 5 câu',
    preTestPercent: null,
    preTestQuestionCount: 0,
    adjustedByPreTest: false,
    remedialCount: 0,
    sessions: [
      {
        sessionId: `${rest.stageId ?? 'stage-1'}-s1`,
        orderIndex: 1,
        weekIndex: 1,
        scheduledDate: '2026-11-17',
        minutes: 45,
        title: 'Buổi 1',
        goal: 'Lấp lỗ hổng kiến thức nền',
        activities,
      },
    ],
    ...rest,
  }
}

export function detail(stages: LearningStage[], overrides: Partial<LearningPathSummary> = {}): LearningPathDetail {
  return { summary: summary(overrides), description: null, rationale: 'Bài A cần lấp lỗ hổng.', stages }
}
