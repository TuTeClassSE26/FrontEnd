export const scheduleQueryKeys = {
  all: ['schedules'] as const,
  myClasses: () => [...scheduleQueryKeys.all, 'myClasses'] as const,
  /** Prefix for all calendar range queries (partial match). */
  calendars: () => [...scheduleQueryKeys.all, 'calendar'] as const,
  calendar: (startDate: string, endDate: string, classId?: string) =>
    [...scheduleQueryKeys.calendars(), { startDate, endDate, classId }] as const,
  teacherStats: (startDate: string, endDate: string) =>
    [...scheduleQueryKeys.all, 'teacherStats', { startDate, endDate }] as const,
  sessionComments: (sessionId: string) =>
    [...scheduleQueryKeys.all, 'sessionComments', sessionId] as const,
  sessionDetail: (sessionId: string) =>
    [...scheduleQueryKeys.all, 'sessionDetail', sessionId] as const,
  patternDetail: (patternId: string) =>
    [...scheduleQueryKeys.all, 'patternDetail', patternId] as const,
  patternPreview: (patternId: string, payload: unknown) =>
    [...scheduleQueryKeys.all, 'patternPreview', patternId, payload] as const,
};
