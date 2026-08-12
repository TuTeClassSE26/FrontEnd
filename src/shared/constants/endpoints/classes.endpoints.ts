export const CLASS_ENDPOINTS = {
  create: '/api/classes',
  studentOverview: (classId?: string) =>
    classId ? `/api/classes/student-overview?classId=${encodeURIComponent(classId)}` : '/api/classes/student-overview',
  join: '/api/classes/join',
} as const;
