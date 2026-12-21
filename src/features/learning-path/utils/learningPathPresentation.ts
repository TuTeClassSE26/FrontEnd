import type {
  ActivityKind,
  ActivityStatus,
  CognitiveLevelName,
  ContentSource,
  LearnerTier,
  LearningActivity,
  LearningPathDetail,
  LearningPathStatus,
  LearningStage,
  QuizQuestionView,
  StageStrategy,
  SubmitActivityPayload,
} from '../types/learningPathApi.types'

export const strategyLabel: Record<StageStrategy, string> = {
  REMEDIATE: 'Lấp lỗ hổng',
  CONSOLIDATE: 'Củng cố',
  EXTEND: 'Nâng cao',
  PRE_TEST: 'Kiểm tra đầu vào',
  FINAL_TEST: 'Kiểm tra tổng kết',
}

/** antd Tag colors; semantic, not the brand accent. */
export const strategyColor: Record<StageStrategy, string> = {
  REMEDIATE: 'volcano',
  CONSOLIDATE: 'gold',
  EXTEND: 'blue',
  PRE_TEST: 'purple',
  FINAL_TEST: 'purple',
}

export const kindLabel: Record<ActivityKind, string> = {
  FLASHCARD: 'Thẻ ghi nhớ',
  MATCHING: 'Nối khái niệm',
  QUIZ: 'Luyện tập',
  CHECKPOINT: 'Checkpoint',
  PRE_TEST: 'Kiểm tra đầu vào',
  FINAL_TEST: 'Kiểm tra tổng kết',
}

export const statusLabel: Record<ActivityStatus, string> = {
  LOCKED: 'Chưa mở',
  AVAILABLE: 'Đang mở',
  COMPLETED: 'Đã xong',
  SKIPPED: 'Bỏ qua',
}

export const pathStatusLabel: Record<LearningPathStatus, string> = {
  DRAFT: 'Nháp',
  PUBLISHED: 'Đang học',
  COMPLETED: 'Hoàn thành',
  ARCHIVED: 'Đã lưu trữ',
}

export const pathStatusColor: Record<LearningPathStatus, string> = {
  DRAFT: 'default',
  PUBLISHED: 'processing',
  COMPLETED: 'success',
  ARCHIVED: 'default',
}

export const tierColor: Record<LearnerTier, string> = {
  WEAK: 'volcano',
  AVERAGE: 'gold',
  STRONG: 'blue',
  INSUFFICIENT_DATA: 'default',
}

/**
 * Student level from the average score out of 10, with Giỏi / Khá / Trung bình / Yếu kept apart (the API only has
 * weak / average / strong tiers). `modifier` picks the colour: `.lp-picker-level--<modifier>`, same as the Học viên page.
 */
export function scoreLevel(score: number): { label: string; modifier: 'good' | 'fair' | 'average' | 'weak' } {
  if (score >= 8) return { label: 'Giỏi', modifier: 'good' }
  if (score >= 6.5) return { label: 'Khá', modifier: 'fair' }
  if (score >= 5) return { label: 'Trung bình', modifier: 'average' }
  return { label: 'Yếu', modifier: 'weak' }
}

/** Học lực shown to the teacher: the four levels from the average score, else the API's own label. */
export function learnerLevelLabel(score: number | null | undefined, fallback: string): string {
  return score === null || score === undefined ? fallback : scoreLevel(score).label
}

export const levelLabel: Record<CognitiveLevelName, string> = {
  Recognize: 'Nhận biết',
  Understand: 'Thông hiểu',
  Apply: 'Vận dụng',
  ApplyHigh: 'Vận dụng cao',
}

/** Minutes per study day a new path starts with; the teacher can change it (15–180). */
export const DEFAULT_SESSION_MINUTES = 15

/** 1 = Thứ 2 … 7 = Chủ nhật (ISO, same as the Backend). */
export const weekdayOptions = [
  { value: 1, label: 'T2' },
  { value: 2, label: 'T3' },
  { value: 3, label: 'T4' },
  { value: 4, label: 'T5' },
  { value: 5, label: 'T6' },
  { value: 6, label: 'T7' },
  { value: 7, label: 'CN' },
] as const

/** How well the student knows a lesson, from the strategy the planner picked for it (weak → remediate, …). */
export const lessonLevelLabel: Partial<Record<StageStrategy, string>> = {
  REMEDIATE: 'Cần củng cố',
  CONSOLIDATE: 'Khá',
  EXTEND: 'Tốt',
}

/** Below this many graded questions the planner ignores the lesson's own rate and uses the student's overall tier. */
export const MIN_QUESTIONS_FOR_LESSON_LEVEL = 3

/** "đúng 85.7% · 14 câu", or only the count when there are too few questions for a rate ("mới làm 1 câu"). */
export function lessonEvidence(percent: number | null, questionCount: number): string {
  if (questionCount < MIN_QUESTIONS_FOR_LESSON_LEVEL || percent === null)
    return questionCount === 0 ? 'chưa làm câu nào' : `mới làm ${questionCount} câu`
  return `đúng ${formatPercent(percent)} · ${questionCount} câu`
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `${Math.round(value * 10) / 10}%`
}

export function formatDelta(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const rounded = Math.round(value * 10) / 10
  return `${rounded > 0 ? '+' : ''}${rounded} điểm %`
}

/** dd/MM from an ISO date (yyyy-MM-dd) without time-zone shifts. */
export function formatShortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-')
  return day && month ? `${day}/${month}` : isoDate
}

/** "Vừa xong", "15 phút trước", "3 giờ trước", "2 ngày trước", or a date after a week. */
export function timeAgo(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return 'Chưa bắt đầu'
  const then = new Date(iso)
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000)
  if (Number.isNaN(minutes)) return '—'
  if (minutes < 1) return 'Vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} ngày trước`
  return then.toLocaleDateString('vi-VN')
}

export function weekdaysText(weekdays: number[]): string {
  return weekdays
    .map((day) => weekdayOptions.find((option) => option.value === day)?.label ?? String(day))
    .join(', ')
}

export function tomorrowIso(today = new Date()): string {
  const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`
}

export function allActivities(detail: LearningPathDetail): LearningActivity[] {
  return detail.stages
    .flatMap((stage) => stage.sessions)
    .flatMap((session) => session.activities)
    .sort((a, b) => a.orderIndex - b.orderIndex)
}

export function currentActivity(detail: LearningPathDetail): LearningActivity | undefined {
  return allActivities(detail).find((activity) => activity.status === 'AVAILABLE')
}

export function isFinished(activity: LearningActivity): boolean {
  return activity.status === 'COMPLETED' || activity.status === 'SKIPPED'
}

/**
 * Attempts the student still has. `attemptCount` also counts practice runs of a finished task, so it can pass
 * `maxAttempts`: never show a negative number.
 */
export function attemptsLeftOf(activity: Pick<LearningActivity, 'maxAttempts' | 'attemptCount'>): number {
  return Math.max(0, activity.maxAttempts - activity.attemptCount)
}

/** One line for the task popup: attempts while the task is open, total runs once it is done. */
export function attemptsText(activity: LearningActivity): string {
  if (isFinished(activity)) return `Đã hoàn thành · đã làm ${activity.attemptCount} lần`
  return `Lượt làm: ${activity.attemptCount}/${activity.maxAttempts} · còn ${attemptsLeftOf(activity)} lượt`
}

export type StageState = 'done' | 'active' | 'locked'

export function stageState(stage: LearningStage): StageState {
  const activities = stage.sessions.flatMap((session) => session.activities)
  if (activities.length > 0 && activities.every(isFinished)) return 'done'
  if (activities.some((activity) => activity.status === 'AVAILABLE' || isFinished(activity))) return 'active'
  return 'locked'
}

export function stageProgress(stage: LearningStage): { done: number; total: number } {
  const activities = stage.sessions.flatMap((session) => session.activities)
  return { done: activities.filter(isFinished).length, total: activities.length }
}

export function totalMissing(detail: LearningPathDetail): number {
  return allActivities(detail).reduce((sum, activity) => sum + activity.missingItemCount, 0)
}

/** Student answers kept by the quiz player: MCQ → chosen option ids, TRUE_FALSE → verdict per statement. */
export type QuizAnswers = Record<string, { selected?: string[]; statements?: Record<string, boolean> }>

export function isTrueFalse(question: QuizQuestionView): boolean {
  return question.type.toUpperCase() === 'TRUE_FALSE'
}

export function answeredCount(questions: QuizQuestionView[], answers: QuizAnswers): number {
  return questions.filter((question) => {
    const answer = answers[question.id]
    if (!answer) return false
    return isTrueFalse(question)
      ? question.options.every((option) => answer.statements?.[option.id] !== undefined)
      : (answer.selected?.length ?? 0) > 0
  }).length
}

export function buildQuizSubmission(questions: QuizQuestionView[], answers: QuizAnswers): SubmitActivityPayload {
  return {
    answers: questions.map((question) => {
      const answer = answers[question.id] ?? {}
      return isTrueFalse(question)
        ? { questionId: question.id, statements: answer.statements ?? {} }
        : { questionId: question.id, selectedOptionIds: answer.selected ?? [] }
    }),
  }
}

export interface PublishGap {
  activity: LearningActivity
  reason: string
  /** No question at all: the API drops it on publish if nothing can be found for it. */
  empty: boolean
}

const QUESTION_ACTIVITY_KINDS = new Set(['QUIZ', 'CHECKPOINT', 'PRE_TEST', 'FINAL_TEST'])

/**
 * Question activities that still lack questions. They never block publishing: the API first fills them from the bank
 * and with AI, drops the ones still empty and warns about the ones still short (LearningPathService.Publish.cs).
 */
export function publishGaps(detail: LearningPathDetail): PublishGap[] {
  return allActivities(detail)
    .filter((a) => QUESTION_ACTIVITY_KINDS.has(a.kind))
    .flatMap((a): PublishGap[] => {
      const count = a.content.questions?.length ?? 0
      if (count === 0) return [{ activity: a, reason: 'chưa có câu hỏi', empty: true }]
      if (a.missingItemCount > 0) return [{ activity: a, reason: `còn thiếu ${a.missingItemCount} câu`, empty: false }]
      return []
    })
}

export interface PublishGapGroup {
  stageId: string
  title: string
  gaps: PublishGap[]
  /** Questions still missing in the group (an empty activity counts its planned size). */
  missing: number
}

/** Gaps grouped by the stage (lesson, pre-test, final test) that holds them, in path order. */
export function groupGapsByStage(detail: LearningPathDetail, gaps: PublishGap[]): PublishGapGroup[] {
  const stageOf = new Map<string, LearningStage>()
  for (const stage of detail.stages)
    for (const session of stage.sessions) for (const activity of session.activities) stageOf.set(activity.activityId, stage)
  const groups = new Map<string, PublishGapGroup>()
  for (const gap of gaps) {
    const stage = stageOf.get(gap.activity.activityId)
    const key = stage?.stageId ?? 'other'
    const group = groups.get(key) ?? { stageId: key, title: stage?.title ?? 'Khác', gaps: [], missing: 0 }
    group.gaps.push(gap)
    group.missing += gap.activity.missingItemCount
    groups.set(key, group)
  }
  return [...groups.values()]
}

export const contentSourceLabel: Record<ContentSource, string> = {
  CURRICULUM: 'Chương trình',
  BANK: 'Kho đề',
  AI: 'AI',
  BANK_AI: 'Kho đề + AI',
  TEACHER: 'Giáo viên',
  KNOWLEDGE_CARD: 'Kho thẻ',
}

/** Practice questions (not challenges) that allow hints but carry none yet: what "AI tạo gợi ý" would fill. */
export function questionsWithoutHints(detail: LearningPathDetail): number {
  return allActivities(detail)
    .filter((a) => a.kind === 'QUIZ' && !a.isChallenge && a.hintsAllowed > 0)
    .reduce((sum, a) => sum + (a.content.questions ?? []).filter((q) => q.hints.length === 0).length, 0)
}

/** Flashcard / matching tasks with nothing in them; the API drops them when publishing. */
export function emptyPractice(detail: LearningPathDetail): LearningActivity[] {
  return allActivities(detail).filter(
    (a) => (a.kind === 'FLASHCARD' && !(a.content.cards?.length ?? 0)) || (a.kind === 'MATCHING' && !(a.content.pairs?.length ?? 0)),
  )
}
