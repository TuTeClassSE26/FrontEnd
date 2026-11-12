import { minutesPerQuestion } from '../data/learningPathQuestionBank'
import type { Draft, Lesson, Task } from '../types/learningPath.types'

export const SESSION_MINUTES = 45

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const addDays = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date
}
const dayMonth = (date: Date) =>
  `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`

/** "09/11 – 13/11": the five working days of week `week`, counted from the start date chosen in step 2. */
export const weekRangeLabel = (start: string, week: number) =>
  `${dayMonth(addDays(start, (week - 1) * 7))} – ${dayMonth(addDays(start, (week - 1) * 7 + 4))}`

/** "12/11 – 18/11": the seven days of week `week`, counted from the start date. */
export const weekSpanLabel = (start: string, week: number) =>
  `${dayMonth(addDays(start, (week - 1) * 7))} – ${dayMonth(addDays(start, (week - 1) * 7 + 6))}`

const WEEKDAY_NAMES = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const weekdayName = (day: number) => WEEKDAY_NAMES[day] ?? ''

/** Monday of the calendar week that holds `start`, moved forward by whole weeks. */
const weekMonday = (start: string, week: number) => {
  const offset = (addDays(start, 0).getUTCDay() + 6) % 7
  return addDays(start, (week - 1) * 7 - offset)
}

/**
 * The n-th session of a week sits on the n-th study day chosen in step 2. Sessions beyond the chosen days have no
 * day yet, which step 3 flags as a warning.
 */
export const sessionDayLabel = (start: string, week: number, index: number, weekdays: number[]) => {
  const day = [...weekdays].sort((a, b) => a - b)[index]
  if (!day) return 'Chưa có thứ'
  const date = studyDate(start, week, day)
  return `${WEEKDAYS[date.getUTCDay()]} ${dayMonth(date)}`
}

/** Calendar date of a study day (1 = Thứ 2 … 7 = Chủ nhật) in week `week` of the plan. */
const studyDate = (start: string, week: number, day: number) => {
  const date = weekMonday(start, week)
  date.setUTCDate(date.getUTCDate() + day - 1)
  return date
}

const fullDate = (date: Date) => `${dayMonth(date)}/${date.getUTCFullYear()}`

/** First and last study day of the plan, e.g. "10/11/2026" – "28/11/2026"; null when no day is chosen. */
export function planDateRange(start: string, weeks: number, weekdays: number[]) {
  if (weekdays.length === 0 || weeks < 1) return null
  const days = [...weekdays].sort((a, b) => a - b)
  return {
    first: fullDate(studyDate(start, 1, days[0])),
    last: fullDate(studyDate(start, weeks, days[days.length - 1])),
  }
}

const WEEKDAY_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

/** Last calendar day of a plan of `weeks` weeks starting on `start`, e.g. 11/11/2026 + 4 weeks → 08/12/2026 (Thứ Ba). */
export function planEndDate(start: string, weeks: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || weeks < 1) return null
  const end = addDays(start, weeks * 7 - 1)
  if (Number.isNaN(end.getTime())) return null
  return { date: fullDate(end), weekday: WEEKDAY_FULL[end.getUTCDay()] }
}

export const requiredQuestions = (task: Task) => task.questionCount ?? (task.method === 'Tự luận' ? 2 : 6)
export const haveQuestions = (task: Task) => task.questions?.length ?? 0
export const missingQuestions = (task: Task) => Math.max(0, requiredQuestions(task) - haveQuestions(task))
/** Duration is derived from the number of questions, so editing the count keeps the session budget honest. */
export const taskMinutes = (task: Task) =>
  Math.round(requiredQuestions(task) * (task.minutesPerQuestion ?? minutesPerQuestion(task.method)))

export const taskSessionIndex = (task: Task, index: number, lesson: Lesson) =>
  task.sessionIndex ?? (index % Math.max(1, lesson.sessions)) + 1

export type SessionSlot = {
  key: string
  lesson: Lesson
  sessionIndex: number
  /** Running number inside the week (Buổi 1…n), following the order of the days. */
  number: number
  /** Study day of the session, 1 = Thứ 2 … 7 = Chủ nhật; undefined when the week has more sessions than days. */
  weekday?: number
  dayLabel: string
  title: string
  capacity: number
  tasks: Task[]
  minutes: number
}

/** "T4 11/11" for a study day of a week. */
export const studyDayLabel = (start: string, week: number, day: number) => {
  const date = studyDate(start, week, day)
  return `${WEEKDAYS[date.getUTCDay()]} ${dayMonth(date)}`
}

/** "11/11" for a study day of a week. */
export const studyDayDate = (start: string, week: number, day: number) => dayMonth(studyDate(start, week, day))

/**
 * Sessions of a week in calendar order. A session keeps the day the teacher picked for it; the others take the
 * study days of step 2 that are still free, first come first served.
 */
export function sessionSlots(draft: Draft, week: number): SessionSlot[] {
  const lessons = draft.lessons.filter(lesson => lesson.selected && lesson.week === week)
  const raw = lessons.flatMap(lesson =>
    Array.from({ length: lesson.sessions }, (_, offset) => {
      const sessionIndex = offset + 1
      const tasks = lesson.tasks.filter((task, index) => taskSessionIndex(task, index, lesson) === sessionIndex)
      const details = lesson.sessionDetails?.[sessionIndex]
      return { lesson, sessionIndex, tasks, details, picked: details?.weekday }
    }),
  )
  const taken = new Set(raw.map(item => item.picked).filter((day): day is number => day !== undefined))
  const free = [...draft.weekdays].sort((x, y) => x - y).filter(day => !taken.has(day))
  let next = 0
  const placed = raw.map(item => ({ ...item, weekday: item.picked ?? free[next++] }))
  return placed
    .map((item, order) => ({ item, order }))
    .sort((x, y) => (x.item.weekday ?? 99) - (y.item.weekday ?? 99) || x.order - y.order)
    .map(({ item }, index) => ({
      key: `${item.lesson.id}-${item.sessionIndex}`,
      lesson: item.lesson,
      sessionIndex: item.sessionIndex,
      number: index + 1,
      weekday: item.weekday,
      dayLabel: item.weekday ? studyDayLabel(draft.start, week, item.weekday) : 'Chưa có thứ',
      title: item.details?.title ?? item.lesson.title,
      capacity: item.details?.duration ?? draft.sessionMinutes,
      tasks: item.tasks,
      minutes: item.tasks.reduce((sum, task) => sum + taskMinutes(task), 0),
    }))
}

export const tasksOfWeek = (draft: Draft, week: number) =>
  draft.lessons.filter(lesson => lesson.selected && lesson.week === week).flatMap(lesson => lesson.tasks)

export const allTasks = (draft: Draft) => draft.lessons.filter(lesson => lesson.selected).flatMap(lesson => lesson.tasks)

export const sumMissing = (tasks: Task[]) => tasks.reduce((sum, task) => sum + missingQuestions(task), 0)

/** How many step-2 topics are covered by at least one task of the plan. */
export function topicCoverage(draft: Draft) {
  const chosen = draft.lessons.flatMap(lesson => (lesson.topics ?? []).filter(topic => topic.selected))
  const used = new Set(allTasks(draft).map(task => task.topic))
  return { covered: chosen.filter(topic => used.has(topic.title)).length, total: chosen.length }
}

export function overloadedSessions(draft: Draft) {
  return Array.from({ length: draft.weeks }, (_, index) => sessionSlots(draft, index + 1))
    .flat()
    .filter(slot => slot.minutes > slot.capacity)
}
