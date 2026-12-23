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
  studentNotifications: '/student/notifications',
  teacherTuition: '/teacher/tuition',
  teacherDashboard: '/teacher/dashboard',
  teacherSubscriptions: '/teacher/subscriptions',
  teacherSchedules: '/teacher/schedules',
  teacherAssignments: '/teacher/assignments',
  teacherChat: '/teacher/chat',
  teacherMaterials: '/teacher/materials',
  teacherLearningPath: '/teacher/learning-path',
  teacherAssignmentImport: '/teacher/assignments/import',
  teacherAssignmentAiGenerate: '/teacher/assignments/ai-generate',
  teacherClassSchedules: (classId: string) => `/classes/${encodeURIComponent(classId)}/schedules`,
  studentClasses: '/student/classes',
  studentDashboard: '/student/dashboard',
  studentMaterials: '/student/materials',
  studentSchedules: '/student/schedules',
  studentAssignments: '/student/assignments',
  studentLearningPath: '/student/learning-path',
  studentChat: '/student/chat',
  studentAttempt: '/student/assignments/:assignmentId/attempts/:attemptId',
  studentAttemptResult: '/student/attempts/:attemptId/result',
  adminOverview: '/admin',
  adminUsers: '/admin/users',
  adminClasses: '/admin/classes',
  adminSubjects: '/admin/subjects',
  adminBilling: '/admin/billing',
} as const

export const APP_ROUTES = ROUTES

export function teacherOverviewPath(classId?: string) {
  return classId ? `${ROUTES.teacherClasses}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherClasses
}

export function teacherDashboardPath(classId?: string) {
  return classId ? `${ROUTES.teacherDashboard}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherDashboard
}

export function teacherTuitionPath(classId?: string) {
  return classId ? `${ROUTES.teacherTuition}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherTuition
}

export function teacherAssignmentsPath(classId?: string) {
  return classId ? `${ROUTES.teacherAssignments}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherAssignments
}

export function teacherChatPath(classId?: string) {
  return classId ? `${ROUTES.teacherChat}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherChat
}

export function teacherLearningPathPath(classId?: string) {
  return classId ? `${ROUTES.teacherLearningPath}?classId=${encodeURIComponent(classId)}` : ROUTES.teacherLearningPath
}

export function studentChatPath(classId?: string) {
  return classId ? `${ROUTES.studentChat}?classId=${encodeURIComponent(classId)}` : ROUTES.studentChat
}

export function chatConversationPath(
  roleName: string,
  classId: string,
  conversationId: string,
  messageId?: string | null,
) {
  const base = roleName === 'Teacher' ? teacherChatPath(classId) : studentChatPath(classId)
  const joiner = base.includes('?') ? '&' : '?'
  const path = `${base}${joiner}conversationId=${encodeURIComponent(conversationId)}`
  if (!messageId) return path
  return `${path}&messageId=${encodeURIComponent(messageId)}`
}

export function isStudentAttemptPath(pathname: string) {
  return /^\/student\/assignments\/[^/]+\/attempts\/[^/]+$/.test(pathname)
}

export function teacherAssignmentImportPath(classId?: string, sessionId?: string) {
  const params = new URLSearchParams()
  if (classId) params.set('classId', classId)
  if (sessionId) params.set('sessionId', sessionId)
  const query = params.toString()
  return query ? `${ROUTES.teacherAssignmentImport}?${query}` : ROUTES.teacherAssignmentImport
}

/** The assignment bank, opened to pick an assignment to give to one session (the "Từ ngân hàng đề" way of creating one). */
export function teacherAssignmentBankPath(classId?: string, sessionId?: string) {
  const params = new URLSearchParams()
  if (classId) params.set('classId', classId)
  if (sessionId) params.set('sessionId', sessionId)
  const query = params.toString()
  return query ? `${ROUTES.teacherMaterials}?${query}` : ROUTES.teacherMaterials
}

export function teacherAssignmentAiGeneratePath(classId?: string, sessionId?: string) {
  const params = new URLSearchParams()
  if (classId) params.set('classId', classId)
  if (sessionId) params.set('sessionId', sessionId)
  const query = params.toString()
  return query ? `${ROUTES.teacherAssignmentAiGenerate}?${query}` : ROUTES.teacherAssignmentAiGenerate
}

export function teacherAssignmentGradingPath(assignmentId: string, classId?: string) {
  const path = `${ROUTES.teacherAssignments}/${encodeURIComponent(assignmentId)}/grading`
  return classId ? `${path}?classId=${encodeURIComponent(classId)}` : path
}

export function teacherRestoredAssignmentEditorPath(assignmentId: string, classId?: string) {
  const path = `${ROUTES.teacherAssignments}/${encodeURIComponent(assignmentId)}/restore-editor`
  return classId ? `${path}?classId=${encodeURIComponent(classId)}` : path
}

export function teacherMockPrePublishAssignmentPath(classId?: string) {
  const path = `${ROUTES.teacherAssignments}/mock-drafts/pre-publish/editor`
  return classId ? `${path}?classId=${encodeURIComponent(classId)}` : path
}

export function teacherAssignmentWorkflowPath(jobId: string, classId?: string, step?: 'editor' | 'settings') {
  const path = `${ROUTES.teacherAssignments}/imports/${encodeURIComponent(jobId)}`
  const params = new URLSearchParams()
  if (classId) params.set('classId', classId)
  if (step) params.set('step', step)
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

export function studentSchedulePath(classId?: string) {
  return classId ? `${ROUTES.studentSchedules}?classId=${encodeURIComponent(classId)}` : ROUTES.studentSchedules
}

export function studentAssignmentPath(classId?: string) {
  return classId ? `${ROUTES.studentAssignments}?classId=${encodeURIComponent(classId)}` : ROUTES.studentAssignments
}

export function studentLearningPathPath(classId?: string) {
  return classId ? `${ROUTES.studentLearningPath}?classId=${encodeURIComponent(classId)}` : ROUTES.studentLearningPath
}

export function studentAttemptPath(assignmentId: string, attemptId: string, classId?: string) {
  const path = `/student/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}`
  return classId ? `${path}?classId=${encodeURIComponent(classId)}` : path
}

export function studentAttemptResultPath(attemptId: string, classId?: string) {
  const path = `/student/attempts/${encodeURIComponent(attemptId)}/result`
  return classId ? `${path}?classId=${encodeURIComponent(classId)}` : path
}

export const teacherAntiCheatReportPath = (assignmentId: string) => `/teacher/assignments/${encodeURIComponent(assignmentId)}/anti-cheat`
