import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { studentAssessmentApi } from "@/features/classes/api/studentAssessment.api";
import { teacherClassKeys } from "@/features/classes/hooks/teacherClassKeys";
import { useScheduleSessionDetail } from "@/features/schedules";
import { createLogger } from "@/services/logger";
import { getStudentProgressSessions } from "../api/studentProgress.api";
import type {
  StudentLearningProcessController,
  StudentLearningProcessInput,
  StudentProgressAssignment,
} from "../types/studentProgress.types";
import { buildProgressSessions, summarizeAttendance } from "../utils/studentProgress.utils";

const logger = createLogger("TeacherStudentDetail");

function isUngradedError(error: unknown) {
  const status = (error as { status?: number } | null)?.status;
  return status === 409 || status === 404;
}

export function useStudentLearningProcess(
  input: StudentLearningProcessInput,
): StudentLearningProcessController {
  const sessionsQuery = useQuery({
    queryKey: teacherClassKeys.studentProgressSessions(input.classId, input.studentId),
    queryFn: () => getStudentProgressSessions(input.classId, input.studentId),
  });
  const sessions = useMemo(
    () => buildProgressSessions(sessionsQuery.data ?? [], input.joinedAt),
    [sessionsQuery.data, input.joinedAt],
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const sessionDetail = useScheduleSessionDetail(selectedSessionId);

  const sessionAssignments = sessionDetail.data?.assignments ?? [];
  const analysisQueries = useQueries({
    queries: sessionAssignments.map((item) => ({
      queryKey: teacherClassKeys.studentAssignmentAnalysis(
        input.classId,
        input.studentId,
        item.assignmentId,
      ),
      enabled: Boolean(selectedSessionId && item.assignmentId),
      retry: false,
      queryFn: async () => {
        try {
          return await studentAssessmentApi.getAssignmentAnalysis(
            input.classId,
            input.studentId,
            item.assignmentId,
          );
        } catch (error) {
          if (isUngradedError(error)) return null;
          throw error;
        }
      },
    })),
  });

  const assignments: StudentProgressAssignment[] = sessionAssignments.map((item, index) => {
    const query = analysisQueries[index];
    if (query?.isLoading || query?.isFetching) {
      return {
        assignmentId: item.assignmentId,
        title: item.title,
        gradingStatus: "Loading",
        score: null,
        teacherComment: null,
        topics: [],
        thinkingLevels: [],
      };
    }
    if (query?.error) {
      return {
        assignmentId: item.assignmentId,
        title: item.title,
        gradingStatus: "Error",
        score: null,
        teacherComment: null,
        topics: [],
        thinkingLevels: [],
      };
    }
    const analysis = query?.data;
    if (!analysis) {
      return {
        assignmentId: item.assignmentId,
        title: item.title,
        gradingStatus: "Ungraded",
        score: null,
        teacherComment: null,
        topics: [],
        thinkingLevels: [],
      };
    }
    return {
      assignmentId: item.assignmentId,
      title: item.title,
      gradingStatus: "Graded",
      score: analysis.score,
      teacherComment: analysis.teacherComment,
      topics: analysis.topics,
      thinkingLevels: analysis.thinkingLevels,
    };
  });

  const selectedSession = sessions.find((session) => session.sessionId === selectedSessionId) ?? null;
  const selectedAssignment =
    assignments.find((item) => item.assignmentId === selectedAssignmentId) ?? null;

  return {
    sessions,
    isLoadingSessions: sessionsQuery.isLoading,
    sessionsError: sessionsQuery.error instanceof Error ? sessionsQuery.error : null,
    retrySessions: () => {
      void sessionsQuery.refetch();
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
    lessonTitle: sessionDetail.data?.lesson?.title?.trim() || selectedSession?.lessonTitle || null,
    assignments,
    isLoadingSession: sessionDetail.isLoading,
    sessionError: sessionDetail.error instanceof Error ? sessionDetail.error : null,
    retrySession: () => {
      void sessionDetail.refetch();
    },
    attendanceStatus: selectedSession?.attendanceStatus ?? null,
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
