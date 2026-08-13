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
  if (role === 'teacher') return APP_ROUTES.teacherOverview;
  if (role === 'student') return APP_ROUTES.studentOverview;
  return APP_ROUTES.adminDashboard;
}

export type PostLoginNavigationKind = 'profile' | 'returnTo' | 'dashboard';

export function postLoginNavigation(role: UserRole, returnTo: string | null | undefined, isFirstLogin: boolean) {
  if (isFirstLogin && role === 'teacher') return { path: APP_ROUTES.teacherProfile, kind: 'profile' } as const;
  if (isFirstLogin && role === 'student') return { path: APP_ROUTES.studentProfile, kind: 'profile' } as const;
  if (!isFirstLogin && isRoleRoute(role, returnTo)) return { path: returnTo, kind: 'returnTo' } as const;
  return { path: dashboardPath(role), kind: 'dashboard' } as const;
}

export function postLoginPath(role: UserRole, returnTo: string | null | undefined, isFirstLogin = false) {
  return postLoginNavigation(role, returnTo, isFirstLogin).path;
}

function isRoleRoute(role: UserRole, returnTo: string | null | undefined): returnTo is string {
  if (!returnTo?.startsWith('/') || returnTo.startsWith('//') || returnTo.includes('\\')) return false;
  const pathname = returnTo.split(/[?#]/, 1)[0];

  if (role === 'teacher') return pathname === '/teacher' || pathname.startsWith('/teacher/');
  if (role === 'student') return pathname === '/student' || pathname.startsWith('/student/') || pathname === '/join-class';
  return pathname === '/admin' || pathname.startsWith('/admin/');
}
