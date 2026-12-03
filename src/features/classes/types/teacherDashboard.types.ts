export type TeacherDashboardSection = 'overview' | 'sessions' | 'tuition' | 'tasks'

export const TEACHER_DASHBOARD_SECTIONS: readonly TeacherDashboardSection[] = ['overview', 'sessions', 'tuition', 'tasks']

export function isTeacherDashboardSection(value: string | null): value is TeacherDashboardSection {
  return TEACHER_DASHBOARD_SECTIONS.includes(value as TeacherDashboardSection)
}
