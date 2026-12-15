/**
 * Adapter: real learning path (Backend API) → state of the student game screens (map, stage detail,
 * flashcard, matching, quiz). The game views keep their look; only the data source changes.
 * Answers are never in the API content before submit: matching/quiz ask `/check` for instant feedback.
 */
import type { LearningTaskKind } from '@/shared/components/gamification'
import { studentQuizExercise, type StudentQuizExercise, type StudentQuizQuestion } from '../data/studentQuizData'
import type {
  ActivityKind,
  LearningActivity,
  LearningPathDetail,
  LearningStage,
} from '../types/learningPathApi.types'
import type {
  MatchingColorThemeKey,
  StageNodeVariant,
  StudentFlashcardDeck,
  StudentLearningPathState,
  StudentLearningStage,
  StudentMatchingExercise,
  StudentStageTask,
} from '../types/studentLearningPath.types'
import { formatShortDate, stageState } from './learningPathPresentation'
import { matchingFromActivity, matchingRounds } from './matchingGame'

const COLOR_KEYS: MatchingColorThemeKey[] = ['coral', 'blue', 'amber', 'emerald', 'violet', 'indigo']
const LEVEL_LABEL: Record<string, StudentQuizQuestion['level']> = {
  Recognize: 'Nhận biết',
  Understand: 'Thông hiểu',
  Apply: 'Vận dụng',
  ApplyHigh: 'Vận dụng cao',
}

export const TEST_KINDS: ActivityKind[] = ['CHECKPOINT', 'PRE_TEST', 'FINAL_TEST']

export function taskKind(kind: ActivityKind): LearningTaskKind {
  if (kind === 'FLASHCARD') return 'lesson'
  if (kind === 'MATCHING' || kind === 'QUIZ') return 'practice'
  return 'exam'
}

/** Which screen plays an activity. Quizzes with TRUE_FALSE questions use the exam player (the game quiz is MCQ only). */
export function gameFor(activity: LearningActivity): 'flashcard' | 'matching' | 'quiz' | 'exam' {
  if (activity.kind === 'FLASHCARD') return 'flashcard'
  if (activity.kind === 'MATCHING') return 'matching'
  const questions = activity.content.questions ?? []
  if (activity.kind === 'QUIZ' && questions.length > 0 && questions.every((q) => q.type !== 'TRUE_FALSE')) return 'quiz'
  return 'exam'
}

export function stageActivities(stage: LearningStage): LearningActivity[] {
  return stage.sessions
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .flatMap((s) => s.activities.slice().sort((a, b) => a.orderIndex - b.orderIndex))
}

const isDone = (a: LearningActivity) => a.status === 'COMPLETED' || a.status === 'SKIPPED'

/** Spreads any number of stages along the map path (the art was drawn for ~4 nodes, left → right). */
export function mapPosition(index: number, total: number): { left: string; top: string } {
  const left = total <= 1 ? 5.5 : 5.5 + (index * 80) / (total - 1)
  const top = index % 2 === 0 ? 66.5 : 53.5
  return { left: `${left.toFixed(1)}%`, top: `${top}%` }
}

function scoreText(percent: number | null): string | undefined {
  return percent === null ? undefined : `${(percent / 10).toFixed(1).replace('.', ',')}/10`
}

function toTask(activity: LearningActivity, stage: LearningStage): StudentStageTask {
  const criteria: string[] = []
  if (activity.passThresholdPercent > 0) criteria.push(`Đạt từ ${activity.passThresholdPercent}% để qua`)
  if (activity.maxAttempts > 0) criteria.push(`Tối đa ${activity.maxAttempts} lần làm (đã làm ${activity.attemptCount})`)
  if (activity.hintsAllowed > 0) criteria.push(`Được xem ${activity.hintsAllowed} gợi ý mỗi câu`)
  if (activity.canTestOut) criteria.push('Đạt ngay lần đầu thì được bỏ qua phần còn lại của chặng')
  if (activity.xpReward > 0) criteria.push(`+${activity.xpReward} XP khi hoàn thành`)
  return {
    id: activity.activityId,
    title: activity.title,
    subject: stage.title,
    duration: `${activity.estimatedMinutes} phút`,
    type: taskKind(activity.kind),
    description: activity.instructions ?? stage.strategyReason ?? stage.strategyLabel,
    criteria,
    completed: isDone(activity),
    score: scoreText(activity.bestScorePercent),
  }
}

function toStage(stage: LearningStage, index: number, total: number): StudentLearningStage {
  const activities = stageActivities(stage)
  const done = activities.filter(isDone).length
  const status = stageState(stage)
  const isLast = index === total - 1
  const variant: StageNodeVariant =
    status === 'done' ? 'completed' : status === 'active' ? 'active' : isLast ? 'final-locked' : 'locked'
  const dates = stage.sessions.map((s) => s.scheduledDate).sort()
  const dateRange = dates.length ? `${formatShortDate(dates[0])} - ${formatShortDate(dates[dates.length - 1])}` : ''
  const percent = activities.length ? Math.round((done / activities.length) * 100) : 0
  return {
    id: index + 1,
    weekLabel: `Chặng ${index + 1}`,
    title: stage.title,
    dateRange,
    variant,
    hasTopCheckBadge: status === 'done',
    statusFooterText:
      status === 'done' ? 'Đã hoàn thành' : status === 'active' ? `${done}/${activities.length} nhiệm vụ` : 'Chưa mở',
    overviewMetaText: stage.strategyLabel,
    overviewBarPercent: percent,
    showProgressBar: status === 'active',
    completedCount: done,
    totalCount: activities.length,
    mapPosition: mapPosition(index, total),
    rewardMedalTitle: `Huy chương ${stage.title}`,
    tasks: activities.map((a) => toTask(a, stage)),
  }
}

const GOAL_TEXT: Record<string, string> = {
  AUTO: 'Lấp lỗ hổng và củng cố kiến thức',
  REINFORCE: 'Củng cố kiến thức đã học',
  ADVANCE: 'Nâng cao, vận dụng',
}

/** Keeps the local game extras (streak, badges, claimed rewards) of `base`, replaces everything about the path. */
/** Time left until the path's end date (inclusive), from `today` (YYYY-MM-DD, local). */
export function remainingTimeLabel(endDate: string | null | undefined, weeks: number, today: string): string {
  if (!endDate) return `${weeks} tuần`
  const day = 24 * 60 * 60 * 1000
  const end = Date.UTC(+endDate.slice(0, 4), +endDate.slice(5, 7) - 1, +endDate.slice(8, 10))
  const now = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10))
  const days = Math.round((end - now) / day) + 1
  if (Number.isNaN(days)) return `${weeks} tuần`
  if (days <= 0) return 'Đã hết hạn'
  if (days < 14) return `${days} ngày`
  return `${Math.round(days / 7)} tuần`
}

function localToday(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function toStudentState(
  detail: LearningPathDetail,
  base: StudentLearningPathState,
  studentName: string,
  today: string = localToday(),
): StudentLearningPathState {
  const { summary } = detail
  const stages = detail.stages
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((stage, index, all) => toStage(stage, index, all.length))
  const completedStages = stages.filter((s) => s.totalCount > 0 && s.completedCount >= s.totalCount).length
  const scored = detail.stages.flatMap(stageActivities).filter((a) => a.bestScorePercent !== null)
  const average = scored.length
    ? scored.reduce((sum, a) => sum + (a.bestScorePercent ?? 0), 0) / scored.length / 10
    : null
  const selected =
    stages.find((s) => s.id === base.selectedStageId) ? base.selectedStageId : (stages.find((s) => s.variant === 'active')?.id ?? 1)
  const range = `${formatShortDate(summary.startDate)} - ${summary.endDate ? formatShortDate(summary.endDate) : '…'}`

  return {
    ...base,
    studentName,
    title: summary.title,
    subjectName: summary.learnerTierLabel,
    durationSummary: `Lộ trình ${summary.weeks} tuần`,
    overallProgressPercent: Math.round(summary.progressPercent),
    completedTasksTotal: summary.completedActivities,
    tasksTotal: summary.totalActivities,
    targetScore: '8,0',
    targetScoreMax: '10',
    targetScoreProgressText: average === null ? 'Chưa có điểm' : `Hiện tại ${average.toFixed(1).replace('.', ',')}`,
    targetSummary: GOAL_TEXT[summary.goal] ?? GOAL_TEXT.AUTO,
    targetDescription: detail.rationale ?? detail.description ?? '',
    remainingWeeksLabel: remainingTimeLabel(summary.endDate, summary.weeks, today),
    remainingDateRange: range,
    fullDateRange: range,
    averageScore: average === null ? '—' : `${average.toFixed(1).replace('.', ',')} / 10`,
    selfStudyHours: `${summary.sessionMinutes} phút/buổi`,
    weeksStudied: summary.weeks,
    weaknesses: detail.stages.filter((s) => s.strategy === 'REMEDIATE').map((s) => s.title),
    strengths: detail.stages.filter((s) => s.strategy === 'EXTEND').map((s) => s.title),
    completedStagesCount: completedStages,
    totalStagesCount: stages.length,
    xp: Math.max(base.xp, summary.earnedXp),
    selectedStageId: selected,
    chestUnlocked: summary.status === 'COMPLETED',
    stages,
  }
}

export function toFlashcardDeck(activity: LearningActivity, stageTitle: string): StudentFlashcardDeck {
  const cards = activity.content.cards ?? []
  return {
    taskId: activity.activityId,
    headerTitle: activity.title,
    badgeLabel: 'Lý thuyết',
    subtitle: stageTitle,
    xpReward: `+${activity.xpReward} XP`,
    taskTypeLabel: 'Flashcard',
    estimatedDuration: `${activity.estimatedMinutes} phút`,
    difficultyLabel: activity.targetLevel ? (LEVEL_LABEL[activity.targetLevel] ?? 'Cơ bản') : 'Cơ bản',
    cards: cards.map((card, index) => ({
      id: card.id,
      order: index + 1,
      sidebarTitle: card.front.length > 40 ? `${card.front.slice(0, 40)}…` : card.front,
      question: card.front,
      hintText: card.hint ?? 'Nhớ lại định nghĩa rồi lật thẻ để kiểm tra.',
      answerFormula: card.back,
      answerExplanation: card.commonMistake ? `Lỗi hay gặp: ${card.commonMistake}` : '',
      answerExample: card.example ?? '',
      completed: false,
    })),
  }
}

/** `correctRightId` is unknown until the student checks a page (see `/check`). */
export function toMatchingExercise(activity: LearningActivity, stageTitle: string): StudentMatchingExercise {
  let left = activity.content.left ?? []
  let right = activity.content.right ?? []
  if (!left.length || !right.length) {
    // A finished task is sent with its full content (pairs / questions), not the left / right columns of a task in play.
    const board = matchingFromActivity(activity)
    if (board) {
      left = board.rounds.flatMap((r, i) => r.left.map((item) => ({ ...item, round: i + 1 })))
      right = board.rounds.flatMap((r, i) => r.right.map((item) => ({ ...item, round: i + 1 })))
    }
  }
  // One page per round (at most 6 pairs, balanced: 7 → 3 + 4). The API tags each right item with its round, so a
  // page only offers its own answers; older data without rounds shows the whole right column on every page.
  const leftRounds = left.every((l) => l.round) ? left.map((l) => l.round!) : matchingRounds(left.length)
  const pages: StudentMatchingExercise['pages'] = []
  let order = 0
  for (let round = 1; round <= Math.max(0, ...leftRounds); round++) {
    const leftItems = left.filter((_, i) => leftRounds[i] === round)
    const start = order
    order += leftItems.length
    pages.push({
      pageNumber: round,
      label: `Lượt ${round}`,
      leftItems: leftItems.map((item, i) => ({
        id: item.id,
        order: start + i + 1,
        formula: item.text,
        correctRightId: '',
        defaultColorKey: COLOR_KEYS[(start + i) % COLOR_KEYS.length],
      })),
      rightItems: right
        .filter((item) => !item.round || item.round === round)
        .map((item) => ({ id: item.id, description: item.text })),
    })
  }
  return {
    title: activity.title,
    subtitle: activity.instructions ?? 'Nối mỗi khái niệm với mô tả đúng',
    subjectLabel: stageTitle,
    topicTitle: stageTitle,
    totalQuestions: left.length,
    initialSeconds: activity.estimatedMinutes * 60,
    pages: pages.length ? pages : [{ pageNumber: 1, label: 'Trang 1', leftItems: [], rightItems: [] }],
  }
}

/** Option ids are kept in `optionIds` (same order as `options`); `correctIndex` is -1 until checked. */
export interface LiveQuizExercise extends StudentQuizExercise {
  activityId: string
  optionIds: Record<string, string[]>
  hints: Record<string, string[]>
  hintsAllowed: number
}

export function toQuizExercise(activity: LearningActivity, stageTitle: string): LiveQuizExercise {
  const questions = activity.content.questions ?? []
  return {
    activityId: activity.activityId,
    title: activity.title,
    subjectLabel: stageTitle,
    topicTitle: stageTitle,
    initialSeconds: activity.estimatedMinutes * 60,
    rewardSteps: studentQuizExercise.rewardSteps,
    hintsAllowed: activity.hintsAllowed,
    optionIds: Object.fromEntries(questions.map((q) => [q.id, q.options.map((o) => o.id)])),
    hints: Object.fromEntries(questions.map((q) => [q.id, q.hints.slice(0, activity.hintsAllowed)])),
    questions: questions.map((q) => ({
      id: q.id,
      level: LEVEL_LABEL[q.level] ?? 'Nhận biết',
      prompt: q.content,
      options: q.options.map((o) => o.content),
      correctIndex: -1,
      explanation: '',
    })),
  }
}

export function findActivity(detail: LearningPathDetail | undefined, activityId: string) {
  if (!detail) return undefined
  for (const stage of detail.stages) {
    const activity = stageActivities(stage).find((a) => a.activityId === activityId)
    if (activity) return { stage, activity }
  }
  return undefined
}
