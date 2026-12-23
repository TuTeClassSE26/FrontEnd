import type { LearningPathSuggestion, LearningPathTracking } from '../types/learningPathApi.types'

/**
 * How the lessons of each path are chosen when creating paths for several students at once: each student's lessons to
 * improve, each student's strong lessons (to go further), or a common set.
 */
export type BulkLessonMode = 'WEAK' | 'STRONG' | 'COMMON'

export type BulkSkipReason = 'NO_DATA' | 'NO_LESSONS' | 'NO_STRONG_LESSONS' | 'SCHEDULE_TOO_SHORT'

export interface BulkPlan {
  studentId: string
  nodeIds: string[]
  /** Why this student gets no path with the current settings; null = it will be created. */
  skip: BulkSkipReason | null
}

export const bulkSkipLabel: Record<BulkSkipReason, string> = {
  NO_DATA: 'Chưa tải được dữ liệu',
  NO_LESSONS: 'Không có bài cần cải thiện',
  NO_STRONG_LESSONS: 'Chưa có bài thế mạnh',
  SCHEDULE_TOO_SHORT: 'Lịch không đủ buổi',
}

/** Lessons the assessment marks as needing work (Bổ trợ / Củng cố), in the suggestion's order. */
export function weakLessonIds(suggestion: LearningPathSuggestion | undefined): string[] {
  return (suggestion?.lessons ?? [])
    .filter((l) => l.strategy === 'REMEDIATE' || l.strategy === 'CONSOLIDATE')
    .map((l) => l.lessonNodeId)
}

/** Lessons the assessment marks as mastered (Nâng cao): the ones an advanced path builds on. */
export function strongLessonIds(suggestion: LearningPathSuggestion | undefined): string[] {
  return (suggestion?.lessons ?? []).filter((l) => l.strategy === 'EXTEND').map((l) => l.lessonNodeId)
}

/** Khá / giỏi: strong overall, or at least one mastered lesson and nothing left to fix. */
export function isAdvancedCandidate(suggestion: LearningPathSuggestion | undefined): boolean {
  if (!suggestion) return false
  if (suggestion.learnerTier === 'STRONG') return true
  return strongLessonIds(suggestion).length > 0 && weakLessonIds(suggestion).length === 0
}

/**
 * Pure: the lessons and outcome of each chosen student. WEAK = each student's own lessons to improve; STRONG = each
 * student's mastered lessons (an advanced path: challenges + harder tests); COMMON = the same
 * lessons for everyone (the planner still adapts every lesson to each student's scores). A path needs one session per
 * lesson plus the final test, like the single-student form.
 */
export function planBulk(
  studentIds: string[],
  suggestions: Map<string, LearningPathSuggestion | undefined>,
  mode: BulkLessonMode,
  commonNodeIds: string[],
  totalSessions: number,
): BulkPlan[] {
  return studentIds.map((studentId) => {
    const suggestion = suggestions.get(studentId)
    if (mode !== 'COMMON' && !suggestion) return { studentId, nodeIds: [], skip: 'NO_DATA' }
    const nodeIds = mode === 'WEAK' ? weakLessonIds(suggestion) : mode === 'STRONG' ? strongLessonIds(suggestion) : commonNodeIds
    if (nodeIds.length === 0) return { studentId, nodeIds, skip: mode === 'STRONG' ? 'NO_STRONG_LESSONS' : 'NO_LESSONS' }
    if (totalSessions < nodeIds.length + 1) return { studentId, nodeIds, skip: 'SCHEDULE_TOO_SHORT' }
    return { studentId, nodeIds, skip: null }
  })
}

/** The student's paths that are still in use (draft or running), newest first. */
export function openPathsOf(rows: LearningPathTracking[], classId: string, studentId: string): LearningPathTracking[] {
  return rows.filter(
    (r) => r.summary.classId === classId && r.summary.studentId === studentId && (r.summary.status === 'DRAFT' || r.summary.status === 'PUBLISHED'),
  )
}
