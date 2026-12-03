import type { LearningPathSuggestion, LearningPathTracking } from '../types/learningPathApi.types'

/** How the lessons of each path are chosen when creating paths for several students at once. */
export type BulkLessonMode = 'WEAK' | 'COMMON'

export type BulkSkipReason = 'NO_DATA' | 'NO_LESSONS' | 'SCHEDULE_TOO_SHORT'

export interface BulkPlan {
  studentId: string
  nodeIds: string[]
  /** Why this student gets no path with the current settings; null = it will be created. */
  skip: BulkSkipReason | null
}

export const bulkSkipLabel: Record<BulkSkipReason, string> = {
  NO_DATA: 'Chưa tải được dữ liệu',
  NO_LESSONS: 'Không có bài cần cải thiện',
  SCHEDULE_TOO_SHORT: 'Lịch không đủ buổi',
}

/** Lessons the assessment marks as needing work (Bổ trợ / Củng cố), in the suggestion's order. */
export function weakLessonIds(suggestion: LearningPathSuggestion | undefined): string[] {
  return (suggestion?.lessons ?? [])
    .filter((l) => l.strategy === 'REMEDIATE' || l.strategy === 'CONSOLIDATE')
    .map((l) => l.lessonNodeId)
}

/**
 * Pure: the lessons and outcome of each chosen student. WEAK = each student's own lessons to improve; COMMON = the same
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
    if (mode === 'WEAK' && !suggestion) return { studentId, nodeIds: [], skip: 'NO_DATA' }
    const nodeIds = mode === 'WEAK' ? weakLessonIds(suggestion) : commonNodeIds
    if (nodeIds.length === 0) return { studentId, nodeIds, skip: 'NO_LESSONS' }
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
