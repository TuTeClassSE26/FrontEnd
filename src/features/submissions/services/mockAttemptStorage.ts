import { createMockStudentAttempt } from '@/mocks/submissions/studentAttempts.mock-data'
import type { StudentAttempt } from '../types/attempt.types'

const key = (attemptId: string) => `tuteclass:mock-attempt:${attemptId}`

export function readMockAttempt(attemptId: string): StudentAttempt | null {
  if (typeof window === 'undefined') return null
  const raw = window.sessionStorage.getItem(key(attemptId))
  if (!raw) return null
  try { return JSON.parse(raw) as StudentAttempt } catch { return null }
}

export function writeMockAttempt(attempt: StudentAttempt) {
  if (typeof window !== 'undefined') window.sessionStorage.setItem(key(attempt.attemptId), JSON.stringify(attempt))
  return attempt
}

export function ensureMockAttempt(input: { attemptId: string; assignmentId: string; classId: string; durationMinutes: number }) {
  return readMockAttempt(input.attemptId) ?? writeMockAttempt(createMockStudentAttempt(input))
}
