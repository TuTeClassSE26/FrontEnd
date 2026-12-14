export type ScheduleEditScope = 'single' | 'pattern';

export interface CalendarPreviewSlot {
  dateIso: string;
  startMinutes: number;
  endMinutes: number;
}

export interface CalendarEditPreview {
  scope: ScheduleEditScope;
  slots: CalendarPreviewSlot[];
  /** Các buổi hiện tại sẽ bị dời/xóa; nếu có thì lịch chỉ làm mờ đúng các buổi này. */
  sourceSessionIds?: string[];
}
