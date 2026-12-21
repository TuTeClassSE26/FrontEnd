import { ROUTES, teacherAssignmentsPath, teacherTuitionPath } from '@/shared/constants/routes'
import type { DashboardTask, DashboardTaskKind } from '../../utils/teacherDashboard.utils'

export const taskLabels: Record<DashboardTaskKind, { title: string; short: string; action: string; chip?: string }> = {
  overdue: { title: 'hóa đơn quá hạn', short: 'quá hạn', action: 'Xem hóa đơn', chip: 'quá hạn nộp học phí' },
  payment: { title: 'thanh toán chờ xác nhận', short: 'chờ xác nhận TT', action: 'Xác nhận' },
  review: { title: 'hóa đơn chờ duyệt phát hành', short: 'chờ duyệt HĐ', action: 'Duyệt' },
  grading: { title: 'bài chờ chấm', short: 'chờ chấm', action: 'Chấm bài' },
  approval: { title: 'yêu cầu vào lớp', short: 'vào lớp', action: 'Xét duyệt' },
}

export const taskHints: Partial<Record<DashboardTaskKind, string>> = {
  payment: 'Học sinh báo đã chuyển khoản, cần đối soát',
  review: 'Hóa đơn tự phát hành khi hết hạn duyệt',
}

/** Trang xử lý của một việc: mở đúng lớp khi việc chỉ thuộc một lớp (hoặc đang lọc một lớp). */
export function taskPath(task: Pick<DashboardTask, 'kind' | 'classes'>, classId?: string | null) {
  const only = classId ?? (task.classes.length === 1 ? task.classes[0].classId : undefined)
  switch (task.kind) {
    case 'grading':
      return teacherAssignmentsPath(only)
    case 'approval':
      return only ? ROUTES.teacherClassApprovals(only) : ROUTES.teacherClasses
    default:
      return teacherTuitionPath(only)
  }
}
