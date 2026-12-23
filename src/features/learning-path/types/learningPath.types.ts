export type Purpose = 'review' | 'personal'
export type Tab = 'content' | 'schedule' | 'tasks'
export type ContentSource = 'bank' | 'upload'
export type SelectionMode = 'priority' | 'balanced' | 'custom'
export type PersonalGoal = 'reinforce' | 'advance' | 'combined'
export type TopicGoal = 'Củng cố' | 'Nâng cao'
export type TopicLevel = 'Nhận biết' | 'Thông hiểu' | 'Vận dụng' | 'Vận dụng cao'
export type Topic = {
  id: string
  title: string
  selected: boolean
  insight?: 'suggested' | 'strong' | 'attention'
  goal?: TopicGoal
  level?: TopicLevel
}
export type QuestionSource = 'Kho đề' | 'AI tạo' | 'Giáo viên'
/** single: pick one option; multi: pick every correct option; fill: type the exact answer. */
export type QuestionKind = 'single' | 'multi' | 'fill'
export type Question = {
  id: number
  text: string
  /** Empty for essay questions. */
  options: string[]
  /** Index of the correct option (single choice). */
  answer: number
  /** single by default; essays have no kind. */
  kind?: QuestionKind
  /** Indexes of the correct options (multi choice). */
  correct?: number[]
  /** Exact answer the student types (fill-in). */
  fillAnswer?: string
  /** Shown one by one when the student asks for help. */
  hints?: string[]
  level: TopicLevel
  minutes: number
  explanation: string
  source: QuestionSource
}
/** How the student plays the task in the app. */
export type PlayMode = 'flashcard' | 'quiz' | 'fillin' | 'quest'
export type Task = {
  id: number
  title: string
  topic: string
  difficulty: string
  method: string
  source: string
  done: boolean
  ai: boolean
  duration?: number
  sessionIndex?: number
  objective?: string
  question?: string
  answer?: string
  minScore?: number
  maxAttempts?: number
  questionCount?: number
  questions?: Question[]
  completion?: string
  feedback?: string
  /** True once the teacher changed an AI/bank suggestion by hand. */
  edited?: boolean
  playMode?: PlayMode
  /** Minutes the student gets per question; falls back to the default of the task's method. */
  minutesPerQuestion?: number
}
export type Lesson = {
  id: number
  week: number
  chapter: string
  title: string
  goal?: string
  difficulty?: string
  sessions: number
  sessionDetails?: Record<number, { title: string; duration?: number; goal: string; weekday?: number }>
  selected: boolean
  topics?: Topic[]
  tasks: Task[]
}
export type RewardMetric = 'completion' | 'average' | 'finished' | 'attendance'
export type RewardJoin = 'and' | 'or'
/**
 * One "metric ≥ value" rule. `join` links it to the condition above it (VÀ by default). VÀ binds tighter than HOẶC,
 * so "A VÀ B HOẶC C" means (A and B) or C.
 */
export type RewardCondition = { id: number; metric: RewardMetric; value: number; join?: RewardJoin }
export type Reward = {
  id: number
  title: string
  type: 'Huy hiệu' | 'Giấy khen' | 'Voucher'
  enabled?: boolean
  description?: string
  conditions: RewardCondition[]
}
export type Draft = {
  purpose: Purpose
  className: string
  subject: string
  period: string
  scope: string
  student: string
  goal: string
  personalGoal: PersonalGoal
  weeks: number
  /** Minutes of one session, chosen in step 2; sessions may override it in their own editor. */
  sessionMinutes: number
  /** Study days of the week chosen in step 2: 1 = Thứ 2 … 6 = Thứ 7, 7 = Chủ nhật. */
  weekdays: number[]
  /** Always weekdays.length; kept so the limits of step 3 and 4 read one number. */
  sessionsPerWeek: number
  start: string
  audience: string
  groupMembers: string[]
  name: string
  lessons: Lesson[]
  contentSource: ContentSource
  uploadFileName: string
  selectionMode: SelectionMode
  reward: boolean
  rewards?: Reward[]
  /** Whether the rewards came from the system defaults or were set by hand in the treasure panel. */
  rewardMode?: 'default' | 'custom'
}
