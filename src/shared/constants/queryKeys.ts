export const QUERY_KEYS = {
  teacherClassesMine: ['teacher-classes', 'mine'],
  teacherClassesMineByStatus: (status: 'Active' | 'Completed') => ['teacher-classes', 'mine', status] as const,
  teacherClassInvitations: (classId: string) => ['teacher-classes', classId, 'invitations'] as const,
  teacherClassActiveInvitation: (classId: string) => ['teacher-classes', classId, 'active-invitation'] as const,
  teacherClassNotes: (classId: string) => ['teacher-classes', classId, 'notes'] as const,
  teacherClassTodos: (classId: string) => ['teacher-classes', classId, 'todos'] as const,
} as const;
