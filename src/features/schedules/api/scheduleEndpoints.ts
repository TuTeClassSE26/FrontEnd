const scheduleBase = '/api/schedules';

export const scheduleEndpoints = {
  myClasses: `${scheduleBase}/my-classes`,
  calendar: `${scheduleBase}/calendar`,
  sessionDetail: (sessionId: string) => `${scheduleBase}/sessions/${encodeURIComponent(sessionId)}`,
  create: `${scheduleBase}/create`,
  updateSession: (sessionId: string) => `${scheduleBase}/sessions/${encodeURIComponent(sessionId)}`,
  patternDetail: (patternId: string) => `${scheduleBase}/patterns/${encodeURIComponent(patternId)}`,
  updatePattern: (patternId: string) => `${scheduleBase}/patterns/${encodeURIComponent(patternId)}`,
  convertToRecurring: (sessionId: string) =>
    `${scheduleBase}/sessions/${encodeURIComponent(sessionId)}/convert-to-recurring`,
  deleteSession: (sessionId: string) => `${scheduleBase}/sessions/${encodeURIComponent(sessionId)}`,
} as const;
