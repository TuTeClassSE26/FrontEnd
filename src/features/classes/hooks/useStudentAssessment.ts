import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { studentAssessmentApi } from '@/features/classes/api/studentAssessment.api';
import { teacherClassKeys } from '@/features/classes/hooks/teacherClassKeys';
import type {
  InsightScope,
  StructuredInsightsResult,
  StudentReviewResult,
  ClassReviewResult,
  UpsertStudentClassNoteInput,
} from '@/features/classes/types/studentAssessment.types';
import { buildStudentOverviewDateRange } from '@/features/classes/utils/studentAssessmentPresentation';

export interface GenerateAssessmentVariables {
  /** false (default) reuses cached output; true forces regeneration. */
  force?: boolean;
  scope?: InsightScope;
  targetRef?: string;
}

export type GenerateAssessmentResult = {
  source: 'insights';
  insights: StructuredInsightsResult;
  reusedExisting: boolean;
};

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
    // Always refetch when the popup reopens so a review created a moment ago is shown.
    staleTime: 0,
    refetchOnMount: 'always',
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

  return useMutation<GenerateAssessmentResult, unknown, GenerateAssessmentVariables | undefined>({
    mutationFn: async (variables) => {
      const force = variables?.force ?? false;
      const scope = variables?.scope ?? 'OVERVIEW';
      const insights = await studentAssessmentApi.generateInsights(classId, studentId, {
        scope,
        targetRef: variables?.targetRef,
        from: range.from,
        to: range.to,
        force,
      });
      if (
        (insights.status === 'READY'
          || insights.status === 'INSUFFICIENT_DATA'
          || insights.status === 'INSUFFICIENT_EVIDENCE'
          || insights.status === 'SAFE_FALLBACK') &&
        insights.insights.length > 0
      ) {
        return {
          source: 'insights',
          insights,
          reusedExisting: Boolean(insights.inputHash) && !force,
        };
      }
      throw new Error(
        insights.fallbackReason?.trim() ||
          'Không tạo được nhận xét AI từ pipeline đánh giá.',
      );
    },
    onSuccess: (result, variables) => {
      const scope = variables?.scope ?? 'OVERVIEW';
      if (scope === 'OVERVIEW') {
        void queryClient.invalidateQueries({
          queryKey: teacherClassKeys.studentOverview(classId, studentId, range),
        });
      }
      message.success(
        result.reusedExisting
          ? 'Đã dùng lại nhận xét AI hiện có.'
          : scope === 'OVERVIEW'
            ? 'Đã tạo nhận xét AI.'
            : 'Đã tạo nhận xét chi tiết.',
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

export const NO_NEW_DATA_MESSAGE = 'Chưa có thay đổi mới. Nhận xét hiện tại vẫn còn đúng.';

/**
 * Single "Nhận xét" button: overview + strengths/weaknesses in one call. The server only
 * regenerates when the student's data changed; otherwise it returns the saved review.
 */
export function useStudentReview(classId: string, studentId: string, joinedAt: string) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const range = buildStudentOverviewDateRange(joinedAt);

  return useMutation<StudentReviewResult, unknown, void>({
    mutationFn: () =>
      studentAssessmentApi.review(classId, studentId, { from: range.from, to: range.to }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: teacherClassKeys.studentOverview(classId, studentId, range),
      });
      if (!result.changed) {
        message.info(NO_NEW_DATA_MESSAGE);
        return;
      }
      const failed = [result.overview, result.highlights].find(
        (item) => item && (item.status === 'FAILED' || item.status === 'STALE'),
      );
      if (failed) {
        message.warning(
          failed.fallbackReason?.trim() || 'Một phần nhận xét chưa tạo được. Vui lòng thử lại sau.',
        );
        return;
      }
      message.success('Đã cập nhật nhận xét.');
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

/**
 * Class-wide "Nhận xét cả lớp": the server checks every active student and reviews, in the
 * background, only those whose data changed.
 */
export function useClassReview(classId: string | undefined) {
  const { message } = App.useApp();

  return useMutation<ClassReviewResult, unknown, void>({
    mutationFn: () => studentAssessmentApi.reviewClass(classId!),
    onSuccess: (result) => {
      if (result.alreadyRunning) {
        message.info('Đang nhận xét cả lớp, vui lòng chờ trong giây lát.');
        return;
      }
      if (result.queuedStudents === 0) {
        message.info(
          result.totalStudents > 0 && result.noDataStudents === result.totalStudents
            ? 'Chưa có học sinh nào có bài đã chấm để nhận xét.'
            : 'Chưa có thay đổi mới. Nhận xét của cả lớp vẫn còn đúng.',
        );
        return;
      }
      message.success(
        `Đang nhận xét ${result.queuedStudents} học sinh có dữ liệu mới. ` +
          'Việc này có thể mất vài phút, mở chi tiết học sinh để xem.',
      );
    },
    onError: (error: unknown) => {
      const msg =
        error instanceof Error && error.message
          ? error.message
          : 'Không thể nhận xét cả lớp. Vui lòng thử lại.';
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
