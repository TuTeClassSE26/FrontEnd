import type {
  GamificationAssetType,
  GamificationItemStatus,
  LearningTaskKind,
} from '@/shared/components/gamification'

export type StageNodeVariant = 'completed' | 'active' | 'locked' | 'final-locked'

export interface StudentStageTask {
  id: string
  title: string
  subject: string
  duration: string
  type: LearningTaskKind
  description: string
  criteria?: string[]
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
  overviewMetaText?: string
  overviewBarPercent?: number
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

export interface StudentAchievementBadge {
  id: string
  title: string
  badgeType: Extract<
    GamificationAssetType,
    'badge-first-week' | 'badge-perfect-score' | 'badge-streak-3d' | 'badge-topic-crown'
  >
  status: GamificationItemStatus
}

export interface StudentFlashcardItem {
  id: string
  order: number
  sidebarTitle: string
  question: string
  hintText: string
  answerFormula: string
  answerExplanation: string
  answerExample: string
  completed: boolean
}

export interface StudentFlashcardDeck {
  taskId: string
  headerTitle: string
  badgeLabel: string
  subtitle: string
  xpReward: string
  taskTypeLabel: string
  estimatedDuration: string
  difficultyLabel: string
  cards: StudentFlashcardItem[]
}

export interface StudentLearningPathState {
  studentName: string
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
  fullDateRange: string
  averageScore: string
  selfStudyHours: string
  weeksStudied: number
  weaknesses: string[]
  strengths: string[]
  completedStagesCount: number
  totalStagesCount: number
  rewardsReceivedCount: number
  earnedMedalsCount: number
  selectedStageId: number
  chestUnlocked: boolean
  chestClaimed: boolean
  achievements: StudentAchievementBadge[]
  flashcardDeck: StudentFlashcardDeck
  stages: StudentLearningStage[]
}
