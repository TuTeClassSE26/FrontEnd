export type AttendanceStatus = 'Present' | 'Absent' | null;
export interface AttendanceStudent {
  studentId: string; fullName: string; studentCode: string | null;
  status: AttendanceStatus; checkedAt: string | null;
}
export interface AttendanceSheet {
  sessionId: string; version: number; rosterToken: string; serverNow: string;
  startDateTime: string; endDateTime: string; editableUntil: string | null;
  hasOpened: boolean; canEdit: boolean; lockReason: string | null; savedAt: string | null;
  students: AttendanceStudent[];
}
export interface SaveAttendance {
  expectedVersion: number; rosterToken: string;
  students: Array<{ studentId: string; status: AttendanceStatus }>;
}
export interface MyAttendance {
  sessionId: string; status: AttendanceStatus; checkedAt: string | null; hasOpened: boolean;
  serverNow: string; startDateTime: string; endDateTime: string; editableUntil: string | null;
  isFinal: boolean; isInRoster: boolean; lockReason: string | null;
}
