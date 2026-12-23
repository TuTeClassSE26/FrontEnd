import type { AttendanceCounts } from "../types/classStudent.types";
import type {
  StudentAttendanceSummary,
  StudentProgressSession,
  StudentProgressSessionRow,
} from "../types/studentProgress.types";

/** Started sessions since the student joined (day precision), numbered oldest → newest, newest first. */
export function buildProgressSessions(
  rows: readonly StudentProgressSessionRow[],
  joinedAt: string,
  now = Date.now(),
): StudentProgressSession[] {
  const joined = new Date(joinedAt);
  joined.setHours(0, 0, 0, 0);
  const from = Number.isNaN(joined.getTime()) ? Number.NEGATIVE_INFINITY : joined.getTime();
  const started = rows
    .filter((row) => {
      const start = Date.parse(row.startDateTime);
      return !Number.isNaN(start) && start >= from && start <= now;
    })
    .sort((left, right) => Date.parse(left.startDateTime) - Date.parse(right.startDateTime));

  return started
    .map((row, index) => ({ ...row, number: index + 1 }))
    .reverse();
}

export function summarizeAttendance(counts: AttendanceCounts | null): StudentAttendanceSummary | null {
  if (!counts) return null;
  const absentSessions = counts.completedSessions - counts.presentSessions;
  const percent = counts.completedSessions === 0
    ? 0
    : Math.round((counts.presentSessions / counts.completedSessions) * 100);
  return {
    presentSessions: counts.presentSessions,
    absentSessions,
    completedSessions: counts.completedSessions,
    percent,
  };
}

export function formatProgressDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}
