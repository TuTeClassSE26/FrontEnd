import { useState } from 'react';
import type { AttendanceSheet, AttendanceStatus } from '../types/attendance.types';

const values = (sheet: AttendanceSheet) => Object.fromEntries(
  sheet.students.map(s => [s.studentId, !sheet.hasOpened && sheet.canEdit ? 'Present' as const : s.status]),
);
export function useAttendanceDraft(sheet: AttendanceSheet) {
  const [source, setSource] = useState(sheet);
  const [baseline, setBaseline] = useState(sheet);
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>(() => values(sheet));
  const dirty = baseline.students.some(s => draft[s.studentId] !== s.status);
  // Never overwrite an unsaved draft after a background refetch.
  if (sheet !== source) {
    setSource(sheet);
    if (!dirty) {
      setBaseline(sheet);
      setDraft(values(sheet));
    }
  }
  const reset = (next: AttendanceSheet) => { setBaseline(next); setDraft(values(next)); };
  return { baseline, draft, dirty, reset,
    stale: sheet.version !== baseline.version || sheet.rosterToken !== baseline.rosterToken,
    setStatus: (id: string, status: AttendanceStatus) => setDraft(old => ({ ...old, [id]: status })),
    setAll: (status: 'Present' | 'Absent') => setDraft(Object.fromEntries(baseline.students.map(s => [s.studentId, status]))),
  };
}
