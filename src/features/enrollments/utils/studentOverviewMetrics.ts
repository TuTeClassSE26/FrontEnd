import dayjs from 'dayjs'
import type { StudentAssignmentListItem } from '@/features/assignments'
import type { StudentAssignmentItem, StudentMetric } from '../types/studentOverview.types'

const PENDING = new Set(['not_started', 'in_progress'])

/** Bài chưa nộp còn hạn, gần hạn nhất trước. */
export function pendingAssignments(items: readonly StudentAssignmentListItem[], now = Date.now()) {
  return items
    .filter((item) => PENDING.has(item.status) && new Date(item.deadline).getTime() >= now)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
}

export function toUpcomingAssignmentItems(items: readonly StudentAssignmentListItem[], limit = 5): StudentAssignmentItem[] {
  return items.slice(0, limit).map((item) => ({
    id: item.assignmentId,
    title: item.title,
    deadline: `Hạn ${dayjs(item.deadline).format('HH:mm DD/MM')}`,
  }))
}

export function gradesMetric(items: readonly StudentAssignmentListItem[]): StudentMetric {
  const graded = items.filter((item) => item.status === 'graded' && item.score != null && (item.maxScore ?? 0) > 0)
  if (graded.length === 0) return { available: false }
  const average = graded.reduce((sum, item) => sum + (item.score! / item.maxScore!) * 10, 0) / graded.length
  return { available: true, value: average.toFixed(1), detail: `Trung bình ${graded.length} bài đã chấm`, meta: 'Thang 10' }
}
