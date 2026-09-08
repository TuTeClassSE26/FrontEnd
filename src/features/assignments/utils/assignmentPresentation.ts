import type { AssignmentPrimaryAction, AssignmentType, StudentAssignmentStatus } from '../types/assignment.types'

export const assignmentStatusPresentation: Record<StudentAssignmentStatus, { label: string; tone: string }> = {
  not_started: { label: 'Chưa làm', tone: 'amber' },
  in_progress: { label: 'Đang làm', tone: 'blue' },
  submitted: { label: 'Đã nộp', tone: 'green' },
  graded: { label: 'Đã chấm', tone: 'green' },
  expired: { label: 'Hết hạn', tone: 'gray' },
  locked: { label: 'Chưa mở', tone: 'gray' },
}

export const assignmentActionLabels: Record<AssignmentPrimaryAction, string> = {
  start: 'Làm bài',
  continue: 'Tiếp tục',
  result: 'Xem bài làm',
  score: 'Xem bài làm',
  none: 'Chưa khả dụng',
}

export const assignmentTypePresentation: Record<AssignmentType, { symbol: string; tone: string }> = {
  session: { symbol: 'π', tone: 'amber' },
  multiple_choice: { symbol: '√x', tone: 'blue' },
  essay: { symbol: '∑', tone: 'green' },
}

export function formatAssignmentDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value))
}

export function formatAssignmentTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))
}
