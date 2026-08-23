export type ScheduleEditScope = 'single' | 'pattern';

export interface CalendarPreviewSlot {
  dateIso: string;
  startMinutes: number;
  endMinutes: number;
}

export interface CalendarEditPreview {
  scope: ScheduleEditScope;
  slots: CalendarPreviewSlot[];
}
