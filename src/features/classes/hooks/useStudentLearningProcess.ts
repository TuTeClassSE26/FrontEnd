import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useScheduleCalendar, useScheduleSessionDetail } from "@/features/schedules";
import { createLogger } from "@/services/logger";
import { getStudentSessionAttendance } from "../api/studentProgress.api";
import type {
  StudentLearningProcessController,
  StudentLearningProcessInput,
  StudentProgressAssignment,
} from "../types/studentProgress.types";
import { buildProgressSessions, summarizeAttendance } from "../utils/studentProgress.utils";

const logger = createLogger("TeacherStudentDetail");

export function useStudentLearningProcess(
  input: StudentLearningProcessInput,
): StudentLearningProcessController {
  const startDate = dayjs(input.joinedAt).format("YYYY-MM-DD");
  const endDate = dayjs().format("YYYY-MM-DD");
  const calendar = useScheduleCalendar(startDate, endDate, input.classId);
  const sessions = useMemo(
    () => buildProgressSessions(calendar.data?.sessions ?? []),
    [calendar.data],
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const sessionDetail = useScheduleSessionDetail(selectedSessionId);
  const attendanceQuery = useQuery({
    queryKey: ["classes", "student-session-attendance", selectedSessionId, input.studentId],
    queryFn: () => getStudentSessionAttendance(selectedSessionId!, input.studentId),
    enabled: Boolean(selectedSessionId),
  });

  const assignments: StudentProgressAssignment[] = (sessionDetail.data?.assignments ?? []).map((item) => ({
    assignmentId: item.assignmentId,
    title: item.title,
  }));
  const selectedSession = sessions.find((session) => session.sessionId === selectedSessionId) ?? null;
  const selectedAssignment = assignments.find((item) => item.assignmentId === selectedAssignmentId) ?? null;

  return {
    sessions,
    isLoadingSessions: calendar.isLoading,
    sessionsError: calendar.error instanceof Error ? calendar.error : null,
    retrySessions: () => {
      void calendar.refetch();
    },
    attendance: summarizeAttendance(input.attendanceCounts),
    selectedSessionId,
    selectSession: (sessionId) => {
      setSelectedSessionId(sessionId);
      if (sessionId !== selectedSessionId) setSelectedAssignmentId(null);
      logger.info("progress.session.selected", {
        classId: input.classId,
        studentId: input.studentId,
        sessionId,
      });
    },
    selectedSession,
    lessonTitle: sessionDetail.data?.lesson?.title?.trim() || null,
    assignments,
    isLoadingSession: sessionDetail.isLoading,
    sessionError: sessionDetail.error instanceof Error ? sessionDetail.error : null,
    retrySession: () => {
      void sessionDetail.refetch();
    },
    attendanceStatus: attendanceQuery.data ?? null,
    isLoadingAttendance: attendanceQuery.isLoading,
    attendanceError: attendanceQuery.error instanceof Error ? attendanceQuery.error : null,
    retryAttendance: () => {
      void attendanceQuery.refetch();
    },
    selectedAssignmentId: selectedAssignment ? selectedAssignmentId : null,
    selectedAssignment,
    selectAssignment: (assignmentId) => {
      setSelectedAssignmentId(assignmentId);
      logger.info("progress.assignment.selected", {
        classId: input.classId,
        studentId: input.studentId,
        assignmentId,
      });
    },
  };
}
