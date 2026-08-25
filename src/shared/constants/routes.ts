export const ROUTES = {
  landing: '/',
  login: '/login',
  register: '/register',
  checkEmail: '/register/check-email',
  verifyEmail: '/verify-email',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  teacherProfile: '/teacher/profile',
  studentProfile: '/student/profile',
  teacherClasses: '/classes',
  teacherCreateClass: '/classes/new',
  teacherStudents: '/classes/students',
  teacherClassSettings: (classId: string) => `/classes/${encodeURIComponent(classId)}/settings`,
  teacherClassApprovals: (classId: string) => `/classes/${encodeURIComponent(classId)}/approval-requests`,
  teacherNotifications: '/teacher/notifications',
  teacherTuition: '/teacher/tuition',
  teacherSchedules: '/teacher/schedules',
  teacherAssignments: '/teacher/assignments',
  teacherAssignmentImport: '/teacher/assignments/import',
  teacherClassSchedules: (classId: string) => `/classes/${encodeURIComponent(classId)}/schedules`,
  studentClasses: '/student/classes',
  studentSchedules: '/student/schedules',
  adminUsers: '/admin/users',
} as const

export const APP_ROUTES = ROUTES

export function teacherOverviewPath(classId?: string) {
  return classId ? `${ROUTES.teacherClasses}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherClasses
}

export function teacherAssignmentsPath(classId?: string) {
  return classId ? `${ROUTES.teacherAssignments}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherAssignments
}

export function teacherAssignmentImportPath(classId?: string) {
  return classId ? `${ROUTES.teacherAssignmentImport}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherAssignmentImport
}

export function teacherExamImportJobPath(jobId: string, classId?: string) {
  const path = `${ROUTES.teacherAssignments}/imports/${encodeURIComponent(jobId)}`
  return classId ? `${path}?classId=${encodeURIComponent(classId)}` : path
}

export function studentSchedulePath(classId?: string) {
  return classId ? `${ROUTES.studentSchedules}?classId=${encodeURIComponent(classId)}` : ROUTES.studentSchedules
}
