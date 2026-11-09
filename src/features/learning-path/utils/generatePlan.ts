import { buildQuestions } from '../data/learningPathQuestionBank'
import type { Draft, Lesson, Task, Topic } from '../types/learningPath.types'

const MCQ_MINUTES = 2.5
const ESSAY_MINUTES = 12.5

const difficultyOf = (topic: Topic) =>
  topic.level === 'Vận dụng cao' ? 'Nâng cao' : topic.level === 'Vận dụng' || topic.level === 'Thông hiểu' ? 'Vận dụng' : 'Cơ bản'

/**
 * Builds the step-3 plan from what the teacher decided in step 2: the chosen lessons and topics, the number of weeks,
 * the study days of the week and the minutes of one session.
 *
 * Every lesson is placed in one week. Lessons are spread over the weeks in order; the sessions of a week are shared
 * between its lessons, and each session gets a multiple-choice drill plus a written task that fit the session length.
 */
export function generatePlan(draft: Draft): Draft {
  const usable = draft.lessons.filter(lesson => lesson.topics?.some(topic => topic.selected))
  if (usable.length === 0) return draft

  const weeks = Math.max(1, draft.weeks)
  const perWeek = Math.max(1, draft.weekdays.length)
  const capacity = Math.max(15, draft.sessionMinutes)
  const mcqCount = Math.max(2, Math.round((capacity * 0.35) / MCQ_MINUTES))
  const essayCount = Math.max(1, Math.floor((capacity - mcqCount * MCQ_MINUTES) / ESSAY_MINUTES))

  const weekOf = (index: number) => (usable.length >= weeks ? Math.floor((index * weeks) / usable.length) + 1 : index + 1)
  const byWeek = new Map<number, Lesson[]>()
  usable.forEach((lesson, index) => byWeek.set(weekOf(index), [...(byWeek.get(weekOf(index)) ?? []), lesson]))

  const sessionsOf = new Map<number, number>()
  byWeek.forEach(group => {
    const base = Math.max(1, Math.floor(perWeek / group.length))
    let extra = Math.max(0, perWeek - base * group.length)
    const richest = [...group].sort((a, b) => (b.topics?.length ?? 0) - (a.topics?.length ?? 0))
    group.forEach(lesson => sessionsOf.set(lesson.id, base))
    richest.forEach(lesson => {
      if (extra > 0) {
        sessionsOf.set(lesson.id, (sessionsOf.get(lesson.id) ?? base) + 1)
        extra -= 1
      }
    })
  })

  let taskId = 0
  let counter = 0
  const makeTask = (topic: Topic, method: 'Trắc nghiệm' | 'Tự luận', sessionIndex: number, taken: Set<string>): Task => {
    const required = method === 'Trắc nghiệm' ? mcqCount : essayCount
    const difficulty = method === 'Trắc nghiệm' ? difficultyOf(topic) : topic.goal === 'Nâng cao' ? 'Nâng cao' : 'Vận dụng'
    // Every third task comes with fewer questions than needed, so the teacher sees where AI can still help.
    const have = counter % 3 === 2 ? Math.max(0, required - 2) : required
    counter += 1
    taskId += 1
    const base = `${topic.title} · ${method === 'Trắc nghiệm' ? 'Luyện cơ bản' : difficulty}`
    // Topics come round again when a lesson has more sessions than topics; keep the titles apart.
    const title = taken.has(base) ? `${base} (buổi ${sessionIndex})` : base
    taken.add(title)
    return {
      id: taskId,
      title,
      topic: topic.title,
      difficulty,
      method,
      source: 'Ngân hàng đề',
      done: false,
      ai: true,
      sessionIndex,
      playMode: method === 'Tự luận' ? 'quest' : counter % 2 === 0 ? 'quiz' : 'flashcard',
      questionCount: required,
      questions: buildQuestions(topic.title, method, have, 'Kho đề'),
    }
  }

  const planned = usable.map((lesson, index): Lesson => {
    const topics = (lesson.topics ?? []).filter(topic => topic.selected)
    const sessions = sessionsOf.get(lesson.id) ?? perWeek
    const tasks: Task[] = []
    const sessionDetails: NonNullable<Lesson['sessionDetails']> = {}
    const taken = new Set<string>()
    for (let session = 1; session <= sessions; session += 1) {
      // Two topics per session; every lap over the topic list shifts by one so the pairs and their order change.
      const lap = Math.floor(((session - 1) * 2) / topics.length)
      const first = topics[((session - 1) * 2 + lap) % topics.length]
      const second = topics[((session - 1) * 2 + 1 + lap) % topics.length]
      tasks.push(makeTask(first, 'Trắc nghiệm', session, taken), makeTask(second, 'Tự luận', session, taken))
      sessionDetails[session] = {
        title: first.title,
        goal: first === second ? `Củng cố ${first.title.toLowerCase()}` : `Củng cố ${first.title.toLowerCase()} và ${second.title.toLowerCase()}`,
      }
    }
    return { ...lesson, week: weekOf(index), sessions, selected: true, sessionDetails, tasks }
  })

  const unused = draft.lessons.filter(lesson => !usable.includes(lesson)).map(lesson => ({ ...lesson, selected: false }))
  return { ...draft, lessons: [...planned, ...unused] }
}
