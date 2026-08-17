export const USER_ENDPOINTS = {
  me: '/api/users/me',
  bank: '/api/users/me/bank',
  teachingWindow: '/api/users/me/teaching-window',
  avatar: '/api/users/me/avatar',
  changePassword: '/api/users/me/change-password',
  sessions: '/api/users/me/sessions',
  revokeSession: (sessionId: string) => `/api/users/me/sessions/${encodeURIComponent(sessionId)}`,
  revokeOtherSessions: '/api/users/me/sessions/revoke-others',
} as const;
