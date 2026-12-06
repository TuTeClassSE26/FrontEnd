import type { AttendanceCounts } from "./classStudent.types";

export type SessionAttendanceStatus = "Present" | "Absent" | "Unknown";

export interface StudentProgressSessionRow {
  sessionId: string;
  startDateTime: string;
  attendanceStatus: SessionAttendanceStatus;
  lessonTitle: string | null;
}

export interface StudentProgressSession extends StudentProgressSessionRow {
  number: number;
}

export type ProgressGradingStatus = "Graded" | "Ungraded" | "Loading" | "Error";

export interface StudentProgressAssignment {
  assignmentId: string;
  title: string;
  gradingStatus: ProgressGradingStatus;
  score: number | null;
  teacherComment: string | null;
  topics: { topicName: string; correctRate: number | null }[];
  thinkingLevels: { level: string; correctRate: number | null }[];
}

export interface StudentAttendanceSummary {
  presentSessions: number;
  absentSessions: number;
  completedSessions: number;
  percent: number;
}

export interface StudentLearningProcessController {
  sessions: StudentProgressSession[];
  isLoadingSessions: boolean;
  sessionsError: Error | null;
  retrySessions: () => void;
  attendance: StudentAttendanceSummary | null;
  selectedSessionId: string | null;
  selectSession: (sessionId: string) => void;
  selectedSession: StudentProgressSession | null;
  lessonTitle: string | null;
  assignments: StudentProgressAssignment[];
  isLoadingSession: boolean;
  sessionError: Error | null;
  retrySession: () => void;
  attendanceStatus: SessionAttendanceStatus | null;
  selectedAssignmentId: string | null;
  selectedAssignment: StudentProgressAssignment | null;
  selectAssignment: (assignmentId: string) => void;
}

export interface StudentLearningProcessInput {
  classId: string;
  studentId: string;
  joinedAt: string;
  attendanceCounts: AttendanceCounts | null;
}
