import type { ScheduleSessionDto } from "@/features/schedules";
import type { AttendanceCounts } from "../types/classStudent.types";
import type {
  StudentAttendanceSummary,
  StudentProgressSession,
} from "../types/studentProgress.types";

export function buildProgressSessions(
  sessions: readonly ScheduleSessionDto[],
  now = Date.now(),
): StudentProgressSession[] {
  const started = sessions
    .filter((session) => {
      if (session.status === "Cancelled") return false;
      const start = Date.parse(session.startDateTime);
      return !Number.isNaN(start) && start <= now;
    })
    .sort((left, right) => Date.parse(left.startDateTime) - Date.parse(right.startDateTime));

  return started
    .map((session, index) => ({
      sessionId: session.sessionId,
      number: index + 1,
      startDateTime: session.startDateTime,
    }))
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
