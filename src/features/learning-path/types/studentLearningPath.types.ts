export type StageNodeVariant = 'completed' | 'active' | 'locked' | 'final-locked'

export interface StudentStageTask {
  id: string
  title: string
  subject: string
  duration: string
  type: 'exam' | 'lesson' | 'practice'
  description: string
  completed: boolean
  score?: string
}

export interface StudentLearningStage {
  id: number
  weekLabel: string
  title: string
  dateRange: string
  variant: StageNodeVariant
  hasTopCheckBadge?: boolean
  statusFooterText?: string
  showProgressBar?: boolean
  completedCount: number
  totalCount: number
  /** Map position in percentage (x, y) */
  mapPosition: {
    left: string
    top: string
  }
  rewardMedalTitle: string
  tasks: StudentStageTask[]
}

export interface StudentLearningPathState {
  title: string
  subjectName: string
  durationSummary: string
  overallProgressPercent: number
  completedTasksTotal: number
  tasksTotal: number
  streakDays: number
  streakGoalHint: string
  targetScore: string
  targetScoreMax: string
  targetScoreProgressText: string
  targetSummary: string
  targetDescription: string
  remainingWeeksLabel: string
  remainingDateRange: string
  weaknesses: string[]
  strengths: string[]
  completedStagesCount: number
  totalStagesCount: number
  rewardsReceivedCount: number
  earnedMedalsCount: number
  selectedStageId: number
  chestUnlocked: boolean
  chestClaimed: boolean
  stages: StudentLearningStage[]
}
