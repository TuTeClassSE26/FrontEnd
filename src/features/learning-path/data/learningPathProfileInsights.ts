export type Trend = 'up' | 'down' | 'flat'
export type Tone = 'low' | 'mid' | 'high' | 'unknown'
export type ScorePoint = { date: string; score: number }
export type Tally = { correct: number; total: number }
/** `recent` is the share of `correct/total` that comes from the last RECENT_ATTEMPTS practice attempts. */
export type TopicStat = Tally & { recent: Tally; note?: string }
export type ProfileError = { title: string; short: string; wrong: number; total: number; topics: string[] }
export type ProfileHistory = { title: string; done: number; delta: string; topics: string[] }
export type ProfileInsights = {
  trend: ScorePoint[]
  practiced: number
  updated: string
  topics: Record<string, TopicStat>
  errors: ProfileError[]
  history: ProfileHistory[]
}

type BaseProfile = { attention: string; score: number; mastery: number }

/**
 * How a level is decided. Every label in the UI comes from these numbers only:
 * percentage = correct answers / answered questions on that topic in the last practice attempts.
 */
export const MIN_SAMPLE = 5
export const LOW_BELOW = 55
export const HIGH_FROM = 70
export const RECENT_ATTEMPTS = 3
export const TREND_DELTA = 8

export const pctOf = (tally: Tally) => (tally.total ? Math.round((tally.correct / tally.total) * 100) : 0)

/** Fewer than MIN_SAMPLE answered questions is not enough evidence to call a topic weak or strong. */
export const toneOf = (tally: Tally): Tone => {
  if (tally.total < MIN_SAMPLE) return 'unknown'
  const pct = pctOf(tally)
  return pct < LOW_BELOW ? 'low' : pct < HIGH_FROM ? 'mid' : 'high'
}
export const toneLabel: Record<Tone, string> = {
  low: 'Cần củng cố',
  mid: 'Trung bình',
  high: 'Vững',
  unknown: 'Chưa đủ dữ liệu',
}

/** Compares the last RECENT_ATTEMPTS attempts with the earlier ones; null when either side has too few questions. */
export const trendOf = (stat: TopicStat): Trend | null => {
  const earlier = { correct: stat.correct - stat.recent.correct, total: stat.total - stat.recent.total }
  if (stat.recent.total < 2 || earlier.total < 2) return null
  const delta = pctOf(stat.recent) - pctOf(earlier)
  return delta >= TREND_DELTA ? 'up' : delta <= -TREND_DELTA ? 'down' : 'flat'
}

/** A chapter is judged on all its questions together, not on the average of its topic percentages. */
export const chapterTally = (titles: string[], insights: ProfileInsights): Tally =>
  titles.reduce(
    (sum, title) => {
      const stat = insights.topics[title]
      return stat ? { correct: sum.correct + stat.correct, total: sum.total + stat.total } : sum
    },
    { correct: 0, total: 0 },
  )

const TEST_DATES = ['2026-08-20', '2026-09-03', '2026-09-17', '2026-10-01', '2026-10-12', '2026-10-22', '2026-11-05']

const hash = (value: string) => [...value].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7)

const minhAnh: ProfileInsights = {
  trend: [
    { date: '2026-08-20', score: 5.2 },
    { date: '2026-09-03', score: 5.6 },
    { date: '2026-09-17', score: 5.9 },
    { date: '2026-10-01', score: 6 },
    { date: '2026-10-12', score: 6.3 },
    { date: '2026-10-22', score: 6.4 },
    { date: '2026-11-05', score: 6.5 },
  ],
  practiced: 12,
  updated: '05/11',
  topics: {
    'Hàm số': { correct: 7, total: 12, recent: { correct: 3, total: 3 } },
    'Đồ thị': {
      correct: 5,
      total: 12,
      recent: { correct: 1, total: 4 },
      note: 'Hay sai khi xác định giao điểm với trục.',
    },
    'Hàm số bậc hai': { correct: 11, total: 18, recent: { correct: 5, total: 6 } },
    Parabol: {
      correct: 4,
      total: 9,
      recent: { correct: 1, total: 4 },
      note: 'Hay sai ở bài tìm đỉnh và trục đối xứng.',
    },
    'Giải phương trình bậc nhất': { correct: 14, total: 18, recent: { correct: 6, total: 6 } },
    'Giải hệ phương trình bậc nhất': {
      correct: 5,
      total: 10,
      recent: { correct: 2, total: 4 },
      note: 'Hay sai ở bài nhiều bước.',
    },
    'Bất phương trình bậc nhất': { correct: 13, total: 18, recent: { correct: 5, total: 7 } },
    'Biểu diễn miền nghiệm': { correct: 11, total: 16, recent: { correct: 4, total: 4 } },
  },
  errors: [
    { title: 'Đọc và suy ra từ đồ thị', short: 'Đọc đồ thị', wrong: 7, total: 12, topics: ['Đồ thị', 'Parabol'] },
    {
      title: 'Bài toán nhiều bước',
      short: 'Bài nhiều bước',
      wrong: 5,
      total: 9,
      topics: ['Giải hệ phương trình bậc nhất', 'Hàm số bậc hai'],
    },
  ],
  history: [
    { title: 'Ôn tập giữa kỳ · tháng 9', done: 90, delta: '+0.6', topics: ['Giải phương trình bậc nhất', 'Hàm số'] },
  ],
}

/** Demo-only insights. Real data would come from the learning-analytics API. */
export function insightsFor(student: string, profile: BaseProfile, topicTitles: string[]): ProfileInsights {
  if (student === 'Nguyễn Minh Anh') return minhAnh
  const topics: Record<string, TopicStat> = {}
  topicTitles.forEach(title => {
    const pct = Math.max(30, Math.min(92, Math.round(profile.mastery + (hash(`${student}${title}`) % 27) - 13)))
    const total = hash(`${title}${student}`) % 7 === 0 ? 3 : 8 + (hash(title) % 8)
    const correct = Math.round((total * pct) / 100)
    const recentTotal = Math.max(1, Math.round(total * 0.3))
    const shape = hash(`${student}${title}x`) % 3
    const recentCorrect =
      shape === 0 ? recentTotal : shape === 1 ? Math.min(1, recentTotal) : Math.round((recentTotal * pct) / 100)
    topics[title] = { correct, total, recent: { correct: Math.min(recentCorrect, correct), total: recentTotal } }
  })
  const weakest = Object.entries(topics)
    .sort((a, b) => pctOf(a[1]) - pctOf(b[1]))
    .slice(0, 2)
    .map(([title]) => title)
  const start = Math.max(3, Math.round((profile.score - 0.9) * 10) / 10)
  return {
    trend: TEST_DATES.map((date, index) => ({
      date,
      score:
        Math.round(
          (start + (profile.score - start) * (index / 6) + (index % 2 ? -0.1 : 0.1) * (index < 6 ? 1 : 0)) * 10,
        ) / 10,
    })),
    practiced: 8 + (hash(student) % 8),
    updated: '05/11',
    topics,
    errors: [
      {
        title: profile.attention,
        short: profile.attention.split(' ').slice(0, 3).join(' '),
        wrong: 4 + (hash(student) % 4),
        total: 10,
        topics: weakest,
      },
    ],
    history: [{ title: 'Ôn tập giữa kỳ · tháng 9', done: 80 + (hash(student) % 15), delta: '+0.4', topics: weakest }],
  }
}
