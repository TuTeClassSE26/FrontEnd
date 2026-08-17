export const CLASS_ENDPOINTS = {
  createOptions: '/api/classes/create-options',
  mine: '/api/classes/mine',
  images: '/api/classes/images',
  create: '/api/classes',
  invitations: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/invitations`,
  notes: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/notes`,
  note: (classId: string, noteId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/notes/${encodeURIComponent(noteId)}`,
  todos: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/todos`,
  todo: (classId: string, todoId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/todos/${encodeURIComponent(todoId)}`,
  classStudents: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/students`,
  classStudentDetail: (classId: string, studentId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}`,
  changeStudentClass: (classId: string, studentId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/change-class`,
  studentOverview: (classId?: string, status?: string) => {
    const params = new URLSearchParams();
    if (classId) params.append('classId', classId);
    if (status && status !== 'All') params.append('status', status);
    const queryString = params.toString();
    return queryString ? `/api/classes/student-overview?${queryString}` : '/api/classes/student-overview';
  },
  joinPreview: '/api/classes/join/preview',
  join: '/api/classes/join',
  joinRequests: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/join-requests`,
  approveJoinRequest: (classId: string, studentId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/join-requests/${encodeURIComponent(studentId)}/approve`,
  rejectJoinRequest: (classId: string, studentId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/join-requests/${encodeURIComponent(studentId)}/reject`,
  settings: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/settings`,
  deleteClass: (classId: string) => `/api/classes/${encodeURIComponent(classId)}`,
  updateInvitation: (classId: string, invitationId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/invitations/${encodeURIComponent(invitationId)}`,
  members: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/members`,
  grades: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/grades`,
  removeStudentFromClass: (classId: string, studentId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/remove`,
} as const;
