import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { studentAssessmentApi } from '@/features/classes/api/studentAssessment.api';
import { teacherClassKeys } from '@/features/classes/hooks/teacherClassKeys';
import type { UpsertStudentClassNoteInput } from '@/features/classes/types/studentAssessment.types';
import { buildStudentOverviewDateRange } from '@/features/classes/utils/studentAssessmentPresentation';

function shouldRetry(attempt: number, error: unknown) {
  const statusCode = (error as { status?: number }).status;
  return statusCode !== 401 && statusCode !== 403 && statusCode !== 404 && attempt < 1;
}

export function useStudentOverview(
  classId: string | undefined,
  studentId: string | undefined,
  joinedAt: string | undefined,
) {
  const range =
    joinedAt != null ? buildStudentOverviewDateRange(joinedAt) : null;
  const enabled = Boolean(classId && studentId && range);

  return useQuery({
    queryKey:
      classId && studentId && range
        ? teacherClassKeys.studentOverview(classId, studentId, range)
        : ['student-overview', 'disabled'],
    enabled,
    retry: shouldRetry,
    queryFn: () =>
      studentAssessmentApi.getOverview(classId!, studentId!, range!.from, range!.to),
  });
}

export function useGenerateAssessmentComment(
  classId: string,
  studentId: string,
  joinedAt: string,
) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const range = buildStudentOverviewDateRange(joinedAt);

  return useMutation({
    mutationFn: () =>
      studentAssessmentApi.generateComment(classId, studentId, range.from, range.to),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({
        queryKey: teacherClassKeys.studentOverview(classId, studentId, range),
      });
      message.success(
        result.reusedExisting
          ? 'Đã dùng lại nhận xét AI hiện có.'
          : 'Đã tạo nhận xét AI.',
      );
    },
    onError: (error: unknown) => {
      const msg =
        error instanceof Error && error.message
          ? error.message
          : 'Không thể tạo nhận xét AI. Vui lòng thử lại.';
      message.error(msg);
    },
  });
}

export function useAssignmentAnalysis(
  classId: string | undefined,
  studentId: string | undefined,
  assignmentId: string | null,
) {
  return useQuery({
    queryKey:
      classId && studentId && assignmentId
        ? teacherClassKeys.studentAssignmentAnalysis(classId, studentId, assignmentId)
        : ['student-analysis', 'disabled'],
    enabled: Boolean(classId && studentId && assignmentId),
    retry: shouldRetry,
    queryFn: () =>
      studentAssessmentApi.getAssignmentAnalysis(classId!, studentId!, assignmentId!),
  });
}

export function useStudentClassNotes(
  classId: string,
  studentId: string,
  searchQuery: string,
) {
  const trimmed = searchQuery.trim();
  return useQuery({
    queryKey: teacherClassKeys.studentClassNotes(classId, studentId, trimmed || undefined),
    queryFn: () => studentAssessmentApi.listNotes(classId, studentId, trimmed || undefined),
    retry: shouldRetry,
  });
}

export function useStudentClassNotesMutations(classId: string, studentId: string) {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: teacherClassKeys.studentClassNotes(classId, studentId),
      }),
      queryClient.invalidateQueries({
        queryKey: ['teacher-class-students', classId],
      }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (input: UpsertStudentClassNoteInput) =>
      studentAssessmentApi.createNote(classId, studentId, input),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ noteId, input }: { noteId: string; input: UpsertStudentClassNoteInput }) =>
      studentAssessmentApi.updateNote(classId, studentId, noteId, input),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (noteId: string) => studentAssessmentApi.deleteNote(classId, studentId, noteId),
    onSuccess: invalidate,
  });

  return { createMutation, updateMutation, deleteMutation };
}
