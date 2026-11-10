import { missingQuestions, requiredQuestions, sessionSlots, type SessionSlot } from './planMetrics'
import type { Draft, Task } from '../types/learningPath.types'

/** must = blocks assigning the plan to students; should = it can still be assigned, but is worth a look. */
export type IssueSeverity = 'must' | 'should'
export type WeekStatus = 'ok' | 'must' | 'should' | 'nosession' | 'empty'
export type IssueFix = 'add-session' | 'edit-session' | 'add-task' | 'fill-questions' | 'over-time'
/** The level of the week → session → task tree where the issue is fixed. */
export type IssueLevel = 'Tuần' | 'Buổi' | 'Nhiệm vụ'

export type PlanIssue = {
  id: string
  severity: IssueSeverity
  week: number
  lessonId?: number
  sessionIndex?: number
  /** Running number of the session inside its week (Buổi 1…n). */
  sessionNumber?: number
  taskId?: number
  level: IssueLevel
  /** Long title used in the panel card. */
  title: string
  /** Short phrase used in the list of issues, e.g. "Dài hơn 30 phút". */
  label: string
  /** Name shown in the overview list: the task title for a task issue, else the label. */
  name?: string
  problem: string
  basis: string
  fix: IssueFix
  topic?: string
  missing?: number
}

export type WeekSummary = {
  week: number
  title: string
  status: WeekStatus
  slots: SessionSlot[]
  tasks: Task[]
  minutes: number
  /** Issues still open (not skipped). */
  issues: PlanIssue[]
  must: number
  should: number
  /** "Nên xem" issues the teacher chose to keep as they are. */
  skipped: number
}

function weekIssues(draft: Draft, week: number, slots: SessionSlot[]): PlanIssue[] {
  const issues: PlanIssue[] = []
  const lessons = draft.lessons.filter(item => item.selected && item.week === week)
  const limit = draft.sessionsPerWeek ?? 7
  const stepTwo = 'Bạn đã chọn ở bước 2 (Thiết lập).'

  if (lessons.length > 0 && slots.length === 0) {
    issues.push({
      id: `w${week}-no-session`,
      severity: 'must',
      week,
      level: 'Tuần',
      title: 'Tuần chưa có buổi nào',
      label: 'Tuần chưa có buổi nào',
      problem: `Tuần ${week} có bài học nhưng chưa có buổi nào để giao cho học sinh.`,
      basis: 'Mỗi tuần cần ít nhất một buổi học.',
      fix: 'add-session',
    })
  }
  if (slots.length > limit) {
    issues.push({
      id: `w${week}-too-many-sessions`,
      severity: 'must',
      week,
      level: 'Tuần',
      title: 'Quá số buổi cho phép',
      label: 'Quá số buổi cho phép',
      problem: `Tuần có ${slots.length} buổi nhưng chỉ chọn ${limit} ngày học mỗi tuần.`,
      basis: `Bạn đã chọn ${limit} ngày học ở bước 2 (Thiết lập).`,
      fix: 'edit-session',
    })
  }

  const usedTopics = new Set(slots.flatMap(slot => slot.tasks.map(task => task.topic)))
  for (const lesson of lessons) {
    for (const topic of lesson.topics ?? []) {
      if (!topic.selected || usedTopics.has(topic.title)) continue
      usedTopics.add(topic.title)
      issues.push({
        id: `w${week}-topic-${lesson.id}-${topic.id}`,
        severity: 'must',
        week,
        lessonId: lesson.id,
        level: 'Tuần',
        title: 'Chủ đề chưa có buổi nào',
        label: `Chủ đề “${topic.title}” chưa có buổi`,
        problem: `Chủ đề “${topic.title}” chưa nằm trong buổi nào của tuần.`,
        basis: `Chủ đề này ${stepTwo.charAt(0).toLowerCase()}${stepTwo.slice(1)}`,
        fix: 'add-task',
        topic: topic.title,
      })
    }
  }

  for (const slot of slots) {
    const common = { week, lessonId: slot.lesson.id, sessionIndex: slot.sessionIndex, sessionNumber: slot.number }
    if (slot.weekday === undefined) {
      issues.push({
        id: `s${slot.key}-no-day`,
        severity: 'must',
        ...common,
        level: 'Buổi',
        title: 'Buổi chưa có thứ',
        label: 'Buổi chưa có thứ',
        problem: `Buổi ${slot.number} chưa được xếp vào ngày học nào.`,
        basis: 'Số buổi nhiều hơn số ngày học đã chọn ở bước 2.',
        fix: 'edit-session',
      })
    }
    if (slot.tasks.length === 0) {
      issues.push({
        id: `s${slot.key}-empty`,
        severity: 'should',
        ...common,
        level: 'Buổi',
        title: 'Buổi chưa có nhiệm vụ',
        label: 'Buổi chưa có nhiệm vụ',
        problem: `Buổi ${slot.number} chưa có nhiệm vụ nào cho học sinh.`,
        basis: 'Mỗi buổi nên có ít nhất một nhiệm vụ.',
        fix: 'add-task',
      })
    }
    if (slot.minutes > slot.capacity) {
      issues.push({
        id: `s${slot.key}-over`,
        severity: 'should',
        ...common,
        level: 'Buổi',
        title: 'Buổi dài hơn thời lượng',
        label: `Dài hơn ${slot.capacity} phút`,
        problem: `Buổi dài ${slot.minutes} phút, vượt ${slot.minutes - slot.capacity} phút.`,
        basis: `Thiết lập ở bước 2: mỗi buổi ${slot.capacity} phút.`,
        fix: 'over-time',
      })
    }
    for (const task of slot.tasks) {
      const missing = missingQuestions(task)
      if (!missing) continue
      issues.push({
        id: `t${task.id}-missing`,
        severity: 'must',
        ...common,
        taskId: task.id,
        level: 'Nhiệm vụ',
        title: `Thiếu ${missing} câu hỏi`,
        label: `${task.title} thiếu ${missing} câu`,
        name: task.title,
        problem: `Nhiệm vụ mới có ${requiredQuestions(task) - missing}/${requiredQuestions(task)} câu.`,
        basis: `Thiết lập ở bước 2 yêu cầu ${requiredQuestions(task)} câu mỗi nhiệm vụ.`,
        fix: 'fill-questions',
        missing,
      })
    }
  }
  return issues
}

/** One summary per week of the plan, 1…draft.weeks, in order. Skipped ("Nên xem") issues do not count. */
export function summarizeWeeks(draft: Draft, skipped: ReadonlySet<string> = new Set()): WeekSummary[] {
  return Array.from({ length: draft.weeks }, (_, index) => {
    const week = index + 1
    const lessons = draft.lessons.filter(item => item.selected && item.week === week)
    const slots = sessionSlots(draft, week)
    const all = weekIssues(draft, week, slots)
    const issues = all.filter(item => !skipped.has(item.id))
    const must = issues.filter(item => item.severity === 'must').length
    const should = issues.length - must
    const status: WeekStatus =
      lessons.length === 0 ? 'empty' : slots.length === 0 && must === 0 ? 'nosession' : must ? 'must' : should ? 'should' : 'ok'
    return {
      week,
      title: lessons[0]?.title ?? '',
      status,
      slots,
      tasks: slots.flatMap(slot => slot.tasks),
      minutes: slots.reduce((sum, slot) => sum + slot.minutes, 0),
      issues,
      must,
      should,
      skipped: all.length - issues.length,
    }
  })
}

/** Must-fix first, then by week: the order of the "việc 1/n" list. */
export const sortIssues = (issues: PlanIssue[]) =>
  [...issues].sort((a, b) => (a.severity === b.severity ? a.week - b.week : a.severity === 'must' ? -1 : 1))
