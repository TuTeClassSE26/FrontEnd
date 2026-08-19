const scheduleBase = '/api/schedules';

export const scheduleEndpoints = {
  myClasses: `${scheduleBase}/my-classes`,
  calendar: `${scheduleBase}/calendar`,
  sessionDetail: (sessionId: string) => `${scheduleBase}/sessions/${encodeURIComponent(sessionId)}`,
  create: `${scheduleBase}/create`,
  updateSession: (sessionId: string) => `${scheduleBase}/sessions/${encodeURIComponent(sessionId)}`,
} as const;
