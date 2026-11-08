import type { Draft, Lesson, Reward, RewardMetric, Task } from '../types/learningPath.types'
import { buildQuestions } from './learningPathQuestionBank'

const initialLessons: Lesson[] = [
  {
    id: 1,
    week: 1,
    chapter: 'Chương 1 · Hàm số',
    title: 'Hàm số và đồ thị',
    sessions: 3,
    sessionDetails: {
      1: {
        title: 'Hàm số và đồ thị',
        goal: 'Nhận biết hàm số, tập xác định và cách đọc đồ thị hàm số bậc nhất.',
      },
      2: {
        title: 'Tính chất của hàm số',
        goal: 'Nắm vững tính đồng biến, nghịch biến và vận dụng vào bài tập.',
      },
      3: {
        title: 'Vận dụng giải bài tập',
        goal: 'Vận dụng kiến thức hàm số để giải các bài tập tổng hợp.',
      },
    },
    selected: true,
    tasks: [
      {
        id: 11,
        questionCount: 6,
        title: 'Nhận biết tập xác định',
        topic: 'Hàm số',
        difficulty: 'Cơ bản',
        method: 'Trắc nghiệm',
        source: 'AI đề xuất',
        done: true,
        ai: true,
      },
      {
        id: 12,
        questionCount: 2,
        title: 'Đọc và phân tích đồ thị',
        topic: 'Đồ thị',
        difficulty: 'Vận dụng',
        method: 'Tự luận',
        source: 'Ngân hàng đề',
        done: true,
        ai: true,
      },
      {
        id: 13,
        title: 'Vận dụng giải bài tập hàm số',
        topic: 'Hàm số',
        difficulty: 'Vận dụng',
        method: 'Trắc nghiệm',
        source: 'Ngân hàng đề',
        done: true,
        ai: false,
        sessionIndex: 3,
        questionCount: 8,
        duration: 30,
      },
    ],
  },
  {
    id: 2,
    week: 1,
    chapter: 'Chương 1 · Hàm số',
    title: 'Hàm số bậc hai',
    sessions: 2,
    selected: true,
    tasks: [
      {
        id: 21,
        questionCount: 6,
        title: 'Xác định đỉnh parabol',
        topic: 'Hàm số bậc hai',
        difficulty: 'Cơ bản',
        method: 'Trắc nghiệm',
        source: 'AI đề xuất',
        done: true,
        ai: true,
      },
      {
        id: 22,
        questionCount: 1,
        title: 'Bài toán tối ưu thực tế',
        topic: 'Parabol',
        difficulty: 'Nâng cao',
        method: 'Tự luận',
        source: 'AI đề xuất',
        done: true,
        ai: true,
      },
    ],
  },
  {
    id: 3,
    week: 2,
    chapter: 'Chương 2 · Phương trình',
    title: 'Phương trình',
    sessions: 2,
    selected: true,
    tasks: [
      {
        id: 31,
        title: 'Giải phương trình bậc nhất',
        topic: 'Giải phương trình bậc nhất',
        difficulty: 'Cơ bản',
        method: 'Trắc nghiệm',
        source: 'Ngân hàng đề',
        done: true,
        ai: false,
        sessionIndex: 1,
        questionCount: 6,
        duration: 15,
        objective: 'Ôn tập và củng cố cách giải phương trình bậc nhất một ẩn.',
      },
      {
        id: 32,
        title: 'Bài toán vận dụng thực tế',
        topic: 'Giải phương trình bậc nhất',
        difficulty: 'Vận dụng',
        method: 'Tự luận',
        source: 'Ngân hàng đề',
        done: true,
        ai: false,
        sessionIndex: 1,
        questionCount: 2,
        duration: 30,
      },
      {
        id: 35,
        title: 'Giải hệ hai phương trình bậc nhất',
        topic: 'Giải hệ phương trình bậc nhất',
        difficulty: 'Vận dụng',
        method: 'Trắc nghiệm',
        source: 'Ngân hàng đề',
        done: true,
        ai: false,
        sessionIndex: 1,
        questionCount: 6,
        duration: 15,
      },
      {
        id: 33,
        title: 'Giải bất phương trình bậc nhất',
        topic: 'Bất phương trình bậc nhất',
        difficulty: 'Cơ bản',
        method: 'Trắc nghiệm',
        source: 'Ngân hàng đề',
        done: true,
        ai: false,
        sessionIndex: 2,
        questionCount: 6,
        duration: 15,
      },
      {
        id: 34,
        title: 'Luyện tập tổng hợp',
        topic: 'Bất phương trình bậc nhất',
        difficulty: 'Nâng cao',
        method: 'Trắc nghiệm',
        source: 'Ngân hàng đề',
        done: true,
        ai: false,
        sessionIndex: 2,
        questionCount: 10,
        duration: 30,
      },
    ],
  },
  {
    id: 4,
    week: 3,
    chapter: 'Chương 3 · Tổng hợp & đánh giá',
    title: 'Tổng hợp & đánh giá',
    sessions: 2,
    selected: true,
    tasks: [
      {
        id: 41,
        questionCount: 6,
        title: 'Biểu diễn miền nghiệm',
        topic: 'Biểu diễn miền nghiệm',
        difficulty: 'Cơ bản',
        method: 'Trắc nghiệm',
        source: 'AI đề xuất',
        done: true,
        ai: true,
      },
    ],
  },
]
/** How many questions each demo task already has; the rest is "thiếu" and can be filled by the teacher or AI. */
const questionsOnHand: Record<number, number> = { 12: 1, 22: 0, 33: 4, 34: 5, 35: 3, 41: 0 }
const defaultRequired = (task: Task) => task.questionCount ?? (task.method === 'Tự luận' ? 2 : 6)

export const seedTask = (task: Task, topic = task.topic): Task => {
  const required = defaultRequired(task)
  const have = Math.min(required, questionsOnHand[task.id] ?? required)
  return {
    ...task,
    topic,
    questionCount: required,
    questions: buildQuestions(topic, task.method, have, task.source === 'Ngân hàng đề' ? 'Kho đề' : 'AI tạo'),
  }
}

const topicTitles: Record<number, [string, string]> = {
  1: ['Hàm số', 'Đồ thị'],
  2: ['Hàm số bậc hai', 'Parabol'],
  3: ['Giải phương trình bậc nhất', 'Giải hệ phương trình bậc nhất'],
  4: ['Bất phương trình bậc nhất', 'Biểu diễn miền nghiệm'],
}
const lessonsWithTopics = initialLessons.map(lesson => ({
  ...lesson,
  goal: `Nắm vững ${lesson.title.toLowerCase()}`,
  difficulty: 'Vận dụng',
  tasks: lesson.tasks.map(task => seedTask(task)),
  topics: [
    {
      id: `${lesson.id}-a`,
      title: topicTitles[lesson.id]?.[0] ?? lesson.tasks[0]?.topic ?? lesson.title,
      selected: true,
      insight: 'suggested' as const,
    },
    {
      id: `${lesson.id}-b`,
      title: topicTitles[lesson.id]?.[1] ?? lesson.tasks[1]?.topic ?? `Luyện tập ${lesson.title.toLowerCase()}`,
      selected: true,
      insight: 'attention' as const,
    },
  ],
}))
export const initial: Draft = {
  purpose: 'review',
  className: '10A1',
  subject: 'Toán',
  period: 'Giữa học kỳ I',
  scope: 'Chương 1–2',
  student: 'Nguyễn Minh Anh',
  goal: 'Ôn tập theo trọng tâm',
  personalGoal: 'reinforce',
  weeks: 3,
  sessionMinutes: 45,
  weekdays: [1, 2, 3, 4, 5],
  sessionsPerWeek: 5,
  start: '2026-11-09',
  audience: 'Cả lớp',
  groupMembers: ['Nguyễn Minh Anh', 'Trần Gia Huy'],
  name: 'Ôn tập Toán 10 · Giữa kỳ I',
  lessons: lessonsWithTopics,
  contentSource: 'bank',
  uploadFileName: '',
  selectionMode: 'priority',
  reward: true,
  rewards: [
    {
      id: 1,
      title: 'Voucher giảm 10% học phí',
      type: 'Voucher',
      enabled: true,
      description: 'Giảm 10% học phí tháng tiếp theo.',
      conditions: [
        { id: 1, metric: 'completion', value: 80 },
        { id: 2, metric: 'average', value: 7 },
      ],
    },
    {
      id: 2,
      title: 'Huy hiệu “Chăm chỉ”',
      type: 'Huy hiệu',
      enabled: true,
      conditions: [{ id: 1, metric: 'finished', value: 2 }],
    },
    { id: 3, title: 'Giấy khen', type: 'Giấy khen', enabled: false, conditions: [] },
  ],
}
export const storeKey = 'teacher-learning-path-draft-v1'
const previousStoreKey = 'learning-path-mock-draft-v1'
type LegacyReward = Reward & { metric?: string; threshold?: number }
const legacyMetrics: Record<string, RewardMetric> = {
  'Tỷ lệ nhiệm vụ': 'completion',
  'Điểm trung bình': 'average',
  'Số bài hoàn thành': 'finished',
}
/** Drafts saved before rewards had a list of conditions carried a single metric and threshold. */
const upgradeReward = (reward: LegacyReward): Reward => {
  if (reward.conditions) return reward
  const metric = reward.metric ? legacyMetrics[reward.metric] : undefined
  return {
    id: reward.id,
    title: reward.title,
    type: reward.type,
    enabled: reward.enabled,
    description: reward.description,
    conditions: metric && reward.threshold ? [{ id: 1, metric, value: reward.threshold }] : [],
  }
}
/** Older drafts only stored how many sessions a week; take that many days starting from Thứ 2. */
function normalizeWeekdays(parsed: Partial<Draft>) {
  const stored = (parsed.weekdays ?? []).filter(day => Number.isInteger(day) && day >= 1 && day <= 7)
  const fallback = Array.from({ length: Math.min(7, Math.max(1, parsed.sessionsPerWeek ?? 5)) }, (_, index) => index + 1)
  const weekdays = [...new Set(stored.length ? stored : fallback)].sort((a, b) => a - b)
  return { weekdays, sessionsPerWeek: weekdays.length }
}
export function readDraft(): Draft {
  try {
    const saved = localStorage.getItem(storeKey) ?? localStorage.getItem(previousStoreKey)
    if (!saved) return initial
    const parsed = JSON.parse(saved) as Partial<Draft>
    const draft = {
      ...initial,
      ...parsed,
      ...normalizeWeekdays(parsed),
      sessionMinutes: Math.min(180, Math.max(15, Math.round(parsed.sessionMinutes ?? 45))),
      rewards: (parsed.rewards ?? []).map(upgradeReward),
    }
    draft.lessons = draft.lessons.map(lesson => ({
      ...lesson,
      tasks: lesson.tasks.map(task => (task.questions ? task : seedTask(task))),
    }))
    const classroom = classOptions[draft.className as keyof typeof classOptions]
    if (!classroom) return initial
    if (draft.subject !== classroom.subject) {
      const scope = subjectScopes[classroom.subject][0]
      return { ...draft, subject: classroom.subject, scope, lessons: lessonsFor(classroom.subject, scope, draft.weeks) }
    }
    return draft
  } catch {
    return initial
  }
}

export const classOptions = {
  '10A1': { subject: 'Toán', students: ['Nguyễn Minh Anh', 'Trần Gia Huy', 'Lê Thu Hà'] },
  '10A2': { subject: 'Toán', students: ['Phạm Khánh Linh', 'Đỗ Minh Quân'] },
  '11B1': { subject: 'Ngữ văn', students: ['Vũ Ngọc Mai', 'Hoàng Gia Bảo'] },
} as const

export const studentProfiles: Record<
  string,
  | {
      strong: string
      attention: string
      source: string
      score: number
      completed: number
      hours: number
      mastery: number
    }
  | undefined
> = {
  'Nguyễn Minh Anh': {
    strong: 'Giải phương trình cơ bản, biến đổi đại số',
    attention: 'Đọc đồ thị và vận dụng nhiều bước',
    source: 'Hồ sơ minh họa · 3 bài luyện gần đây',
    score: 6.5,
    completed: 12,
    hours: 8,
    mastery: 65,
  },
  'Trần Gia Huy': {
    strong: 'Đọc bảng biến thiên và nhận dạng hàm số',
    attention: 'Trình bày lời giải tự luận',
    source: 'Hồ sơ minh họa · 2 bài luyện gần đây',
    score: 7.2,
    completed: 10,
    hours: 6,
    mastery: 72,
  },
  'Lê Thu Hà': {
    strong: 'Lập luận đại số và giải hệ phương trình',
    attention: 'Bài toán ứng dụng đồ thị',
    source: 'Hồ sơ minh họa · 4 bài luyện gần đây',
    score: 7.8,
    completed: 15,
    hours: 10,
    mastery: 78,
  },
  'Phạm Khánh Linh': {
    strong: 'Tính toán và nhận biết đồ thị',
    attention: 'Liên hệ dữ kiện thực tế',
    source: 'Hồ sơ minh họa · 2 bài luyện gần đây',
    score: 6.8,
    completed: 9,
    hours: 5,
    mastery: 68,
  },
  'Đỗ Minh Quân': {
    strong: 'Giải phương trình',
    attention: 'Phân tích hàm số bậc hai',
    source: 'Hồ sơ minh họa · 3 bài luyện gần đây',
    score: 7.1,
    completed: 11,
    hours: 7,
    mastery: 71,
  },
}

export const subjectScopes: Record<string, string[]> = {
  Toán: ['Chương 1–2', 'Chương 1', 'Chương 2–3'],
  'Ngữ văn': ['Đọc hiểu & viết', 'Đọc hiểu', 'Viết nghị luận'],
  'Tiếng Anh': ['Units 1–3', 'Units 1–2', 'Unit 3'],
}

export function lessonsFor(subject: string, scope: string, weeks: number): Lesson[] {
  const titles =
    subject === 'Toán'
      ? ['Hàm số và đồ thị', 'Hàm số bậc hai', 'Phương trình và hệ phương trình', 'Bất phương trình bậc nhất']
      : subject === 'Ngữ văn'
        ? ['Đọc hiểu văn bản', 'Phân tích tác phẩm', 'Viết đoạn nghị luận', 'Luyện đề tổng hợp']
        : ['Từ vựng theo chủ đề', 'Ngữ pháp trọng tâm', 'Kỹ năng đọc hiểu', 'Luyện tập giao tiếp']
  const count = scope.includes('1–2') || scope.includes('1–3') || scope.includes('&') ? 4 : 2
  return initialLessons.slice(0, count).map((lesson, index) => ({
    ...lesson,
    title: titles[index],
    chapter: `${scope} · ${subject}`,
    week: Math.min(weeks, Math.floor(index / 2) + 1),
    goal: `Nắm vững ${titles[index].toLowerCase()}`,
    difficulty: 'Vận dụng',
    topics: [
      { id: `${lesson.id}-a`, title: titles[index], selected: true, insight: 'suggested' as const },
      {
        id: `${lesson.id}-b`,
        title: `Luyện tập ${titles[index].toLowerCase()}`,
        selected: true,
        insight: 'attention' as const,
      },
    ],
    tasks: lesson.tasks.map(task => ({
      ...seedTask(task, titles[index]),
      title: `${titles[index]} · ${task.difficulty}`,
      ai: true,
    })),
  }))
}
