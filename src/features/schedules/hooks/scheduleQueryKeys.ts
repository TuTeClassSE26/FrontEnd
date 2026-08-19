export const scheduleQueryKeys = {
  all: ['schedules'] as const,
  myClasses: () => [...scheduleQueryKeys.all, 'myClasses'] as const,
  calendar: (startDate: string, endDate: string, classId?: string) =>
    [...scheduleQueryKeys.all, 'calendar', { startDate, endDate, classId }] as const,
  sessionDetail: (sessionId: string) =>
    [...scheduleQueryKeys.all, 'sessionDetail', sessionId] as const,
};
