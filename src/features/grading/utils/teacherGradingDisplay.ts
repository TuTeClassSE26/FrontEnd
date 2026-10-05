import type { TeacherGradingStudent } from '../types/teacherGrading.types'
export function formatPoints(value: number) {
  return Number(value.toFixed(2)).toString()
}

export function formatDeadline(deadline: string | null) {
  if (!deadline) return 'Không có hạn nộp'
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(deadline))
}

export function statusLabel(student: TeacherGradingStudent) {
  if (student.status === 'needs_grading') return 'Cần chấm'
  if (student.status === 'late') return 'Nộp muộn'
  if (student.finalScore != null)
    return `${formatPoints(student.finalScore)} điểm`
  return `${formatPoints(student.subtotal)} điểm`
}

export function saveStateLabel(state: TeacherGradingStudent['saveState']) {
  if (state === 'saving') return 'Đang lưu…'
  if (state === 'saved') return 'Đã lưu'
  if (state === 'error') return 'Lưu thất bại'
  return ''
}
