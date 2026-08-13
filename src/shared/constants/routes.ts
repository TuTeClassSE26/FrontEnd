import type { UserRole } from '../../features/auth/types';

export const APP_ROUTES = {
  home: '/',
  login: '/login',
  forbidden: '/forbidden',
  adminDashboard: '/admin',
  studentOverview: '/student/overview',
  studentProfile: '/student/profile',
  teacherOverview: '/teacher/overview',
  teacherProfile: '/teacher/profile',
} as const;

export function teacherOverviewPath(classId?: string) {
  return classId
    ? `${APP_ROUTES.teacherOverview}?classId=${encodeURIComponent(classId)}`
    : APP_ROUTES.teacherOverview;
}

export function dashboardPath(role: UserRole) {
  if (role === 'teacher') return APP_ROUTES.teacherProfile;
  if (role === 'student') return APP_ROUTES.studentOverview;
  return APP_ROUTES.adminDashboard;
}
