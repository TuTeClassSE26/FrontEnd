export const CLASS_ENDPOINTS = {
  createOptions: '/api/classes/create-options',
  mine: '/api/classes/mine',
  images: '/api/classes/images',
  create: '/api/classes',
  invitations: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/invitations`,
  classStudents: (classId: string) => `/api/classes/${encodeURIComponent(classId)}/students`,
  classStudentDetail: (classId: string, studentId: string) =>
    `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}`,
  studentOverview: (classId?: string) =>
    classId
      ? `/api/classes/student-overview?classId=${encodeURIComponent(classId)}`
      : '/api/classes/student-overview',
  joinPreview: '/api/classes/join/preview',
  join: '/api/classes/join',
} as const;
