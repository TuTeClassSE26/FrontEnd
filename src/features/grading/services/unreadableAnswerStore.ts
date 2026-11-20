/** Tracks essay answers the AI could not read (empty or OCR failed) so the question map can flag them. */
const unreadable = new Set<string>()
const listeners = new Set<() => void>()
let version = 0

const keyOf = (attemptId: string, questionId: string) =>
  `${attemptId.toLowerCase()}:${questionId.toLowerCase()}`

const emit = () => {
  version += 1
  listeners.forEach((listener) => listener())
}

export const UNREADABLE_ANSWER_TITLE =
  'Bài làm trống hoặc chưa nhận diện được nội dung · Cần chấm thủ công'

export function isUnreadableAiError(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error ?? '')
  const detail = (error as { response?: { data?: unknown } } | null)?.response?.data
  const haystack = `${text} ${typeof detail === 'string' ? detail : JSON.stringify(detail ?? '')}`
  return /chưa nhận diện được nội dung|không nhận diện được nội dung/i.test(haystack)
}

export function markAnswerUnreadable(attemptId: string, questionId: string) {
  const key = keyOf(attemptId, questionId)
  if (unreadable.has(key)) return
  unreadable.add(key)
  emit()
}

export function clearAnswerUnreadable(attemptId: string, questionId: string) {
  if (unreadable.delete(keyOf(attemptId, questionId))) emit()
}

export function isAnswerUnreadable(attemptId: string | undefined, questionId: string) {
  return attemptId ? unreadable.has(keyOf(attemptId, questionId)) : false
}

export function subscribeUnreadableAnswers(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getUnreadableAnswersVersion = () => version
