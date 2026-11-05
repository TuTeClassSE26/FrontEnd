import type { Draft, Lesson } from '../types/learningPath.types'

const initialLessons: Lesson[] = [
  { id: 1, week: 1, chapter: 'Chương 1 · Hàm số', title: 'Hàm số và đồ thị', sessions: 2, selected: true, tasks: [
    { id: 11, title: 'Nhận biết tập xác định', topic: 'Hàm số', difficulty: 'Cơ bản', method: 'Trắc nghiệm', source: 'AI đề xuất', done: true, ai: true },
    { id: 12, title: 'Đọc và phân tích đồ thị', topic: 'Đồ thị', difficulty: 'Vận dụng', method: 'Tự luận', source: 'Ngân hàng đề', done: true, ai: true },
  ] },
  { id: 2, week: 1, chapter: 'Chương 1 · Hàm số', title: 'Hàm số bậc hai', sessions: 2, selected: true, tasks: [
    { id: 21, title: 'Xác định đỉnh parabol', topic: 'Hàm số bậc hai', difficulty: 'Cơ bản', method: 'Trắc nghiệm', source: 'AI đề xuất', done: true, ai: true },
    { id: 22, title: 'Bài toán tối ưu thực tế', topic: 'Parabol', difficulty: 'Nâng cao', method: 'Tự luận', source: 'AI đề xuất', done: true, ai: true },
  ] },
  { id: 3, week: 2, chapter: 'Chương 2 · Phương trình', title: 'Phương trình và hệ phương trình', sessions: 2, selected: true, tasks: [
    { id: 31, title: 'Giải hệ phương trình hai ẩn', topic: 'Hệ phương trình', difficulty: 'Vận dụng', method: 'Tự luận', source: 'Ngân hàng đề', done: true, ai: true },
  ] },
  { id: 4, week: 3, chapter: 'Chương 2 · Phương trình', title: 'Bất phương trình bậc nhất', sessions: 1, selected: true, tasks: [
    { id: 41, title: 'Biểu diễn miền nghiệm', topic: 'Bất phương trình', difficulty: 'Cơ bản', method: 'Trắc nghiệm', source: 'AI đề xuất', done: true, ai: true },
  ] },
]
export const initial: Draft = { purpose: 'review', className: '10A1', subject: 'Toán', period: 'Giữa học kỳ I', scope: 'Chương 1–2', student: 'Nguyễn Minh Anh', goal: 'Củng cố kiến thức trọng tâm', weeks: 3, start: '2026-11-09', audience: 'Cả lớp', groupMembers: ['Nguyễn Minh Anh', 'Trần Gia Huy'], name: 'Ôn tập Toán 10 · Giữa kỳ I', lessons: initialLessons, reward: false }
export const storeKey = 'teacher-learning-path-draft-v1'
const previousStoreKey = 'learning-path-mock-draft-v1'
export function readDraft(): Draft {
  try {
    const saved = localStorage.getItem(storeKey) ?? localStorage.getItem(previousStoreKey)
    return saved ? { ...initial, ...(JSON.parse(saved) as Partial<Draft>) } : initial
  } catch {
    return initial
  }
}

export const classOptions = {
  '10A1': { subjects: ['Toán', 'Ngữ văn', 'Tiếng Anh'], students: ['Nguyễn Minh Anh', 'Trần Gia Huy', 'Lê Thu Hà'] },
  '10A2': { subjects: ['Toán', 'Tiếng Anh'], students: ['Phạm Khánh Linh', 'Đỗ Minh Quân'] },
  '11B1': { subjects: ['Toán', 'Ngữ văn'], students: ['Vũ Ngọc Mai', 'Hoàng Gia Bảo'] },
} as const

export const subjectScopes: Record<string, string[]> = {
  Toán: ['Chương 1–2', 'Chương 1', 'Chương 2–3'],
  'Ngữ văn': ['Đọc hiểu & viết', 'Đọc hiểu', 'Viết nghị luận'],
  'Tiếng Anh': ['Units 1–3', 'Units 1–2', 'Unit 3'],
}

export function lessonsFor(subject: string, scope: string, weeks: number): Lesson[] {
  const titles = subject === 'Toán'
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
    tasks: lesson.tasks.map(task => ({ ...task, topic: titles[index], title: `${titles[index]} · ${task.difficulty}`, ai: true })),
  }))
}
