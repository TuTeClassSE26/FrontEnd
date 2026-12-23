export const teacherClassKeys = {
  all: ['classes'] as const,
  mine: (status = 'All') => [...teacherClassKeys.all, 'mine', status] as const,
  invitations: (classId: string) => [...teacherClassKeys.all, classId, 'invitations'] as const,
  activeInvitation: (classId: string) => [...teacherClassKeys.all, classId, 'active-invitation'] as const,
  notes: (classId: string) => [...teacherClassKeys.all, classId, 'notes'] as const,
  todos: (classId: string) => [...teacherClassKeys.all, classId, 'todos'] as const,
  students: (classId: string, query: object) => [...teacherClassKeys.all, classId, 'students', query] as const,
  student: (classId: string, studentId: string) => [...teacherClassKeys.all, classId, 'students', studentId] as const,
  studentOverview: (classId: string, studentId: string, range: { from: string; to: string }) =>
    [...teacherClassKeys.all, classId, 'students', studentId, 'overview', range] as const,
  studentProgressSessions: (classId: string, studentId: string) =>
    [...teacherClassKeys.all, classId, 'students', studentId, 'progress-sessions'] as const,
  studentAssignmentAnalysis: (classId: string, studentId: string, assignmentId: string) =>
    [...teacherClassKeys.all, classId, 'students', studentId, 'analysis', assignmentId] as const,
  studentClassNotes: (classId: string, studentId: string, q?: string) =>
    [...teacherClassKeys.all, classId, 'students', studentId, 'notes', q ?? ''] as const,
  joinRequests: (classId: string, query: object) => [...teacherClassKeys.all, classId, 'join-requests', query] as const,
  settings: (classId: string) => [...teacherClassKeys.all, classId, 'settings'] as const,
  createOptions: () => [...teacherClassKeys.all, 'create-options'] as const,
}
