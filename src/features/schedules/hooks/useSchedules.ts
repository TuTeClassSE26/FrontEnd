import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { schedulesApi } from '../api/schedules.api';
import { scheduleQueryKeys } from './scheduleQueryKeys';
import type {
  ConvertToRecurringPayload,
  CreateScheduleInputDto,
  UpdatePatternPayload,
  UpdateLessonContentPayload,
  UpdateSessionPayload,
  UpdateSessionStatusPayload,
} from '../types/schedule.types';

async function refreshScheduleQueries(
  queryClient: QueryClient,
  options?: { sessionId?: string; patternId?: string }
) {
  if (options?.sessionId) {
    await queryClient.invalidateQueries({
      queryKey: scheduleQueryKeys.sessionDetail(options.sessionId),
    });
  }
  if (options?.patternId) {
    await queryClient.invalidateQueries({
      queryKey: scheduleQueryKeys.patternDetail(options.patternId),
    });
  }
  await queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.all });
  await queryClient.refetchQueries({ queryKey: scheduleQueryKeys.calendars() });
}

export function useMyScheduleClasses() {
  return useQuery({
    queryKey: scheduleQueryKeys.myClasses(),
    queryFn: () => schedulesApi.getMyClasses(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useScheduleCalendar(
  startDate: string,
  endDate: string,
  classId?: string,
  enabled = true
) {
  return useQuery({
    queryKey: scheduleQueryKeys.calendar(startDate, endDate, classId),
    queryFn: () => schedulesApi.getCalendar({ startDate, endDate, classId }),
    enabled: Boolean(startDate && endDate) && enabled,
    staleTime: 60 * 1000,
  });
}

export function useScheduleSessionDetail(sessionId?: string | null) {
  return useQuery({
    queryKey: scheduleQueryKeys.sessionDetail(sessionId ?? ''),
    queryFn: () => schedulesApi.getSessionDetail(sessionId!),
    enabled: Boolean(sessionId),
  });
}

export function useSchedulePattern(patternId?: string | null, enabled = true) {
  return useQuery({
    queryKey: scheduleQueryKeys.patternDetail(patternId ?? ''),
    queryFn: () => schedulesApi.getPattern(patternId!),
    enabled: Boolean(patternId) && enabled,
  });
}

export function useUpdateLessonContentMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateLessonContentPayload) =>
      schedulesApi.updateLessonContent(sessionId, payload),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient, { sessionId });
    },
  });
}

export function useLessonComments(sessionId?: string | null) {
  return useQuery({
    queryKey: scheduleQueryKeys.sessionComments(sessionId ?? ''),
    queryFn: () => schedulesApi.getLessonComments(sessionId!),
    enabled: Boolean(sessionId),
  });
}

function refreshLessonComments(queryClient: QueryClient, sessionId: string) {
  return queryClient.invalidateQueries({
    queryKey: scheduleQueryKeys.sessionComments(sessionId),
  });
}

export function useCreateLessonCommentMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { content: string; parentCommentId?: string | null }) =>
      schedulesApi.createLessonComment(sessionId, input.content, input.parentCommentId),
    onSuccess: async () => {
      await refreshLessonComments(queryClient, sessionId);
    },
  });
}

export function useUpdateLessonCommentMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { commentId: string; content: string }) =>
      schedulesApi.updateLessonComment(sessionId, input.commentId, input.content),
    onSuccess: async () => {
      await refreshLessonComments(queryClient, sessionId);
    },
  });
}

export function useDeleteLessonCommentMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => schedulesApi.deleteLessonComment(sessionId, commentId),
    onSuccess: async () => {
      await refreshLessonComments(queryClient, sessionId);
    },
  });
}

export function useUpdateSessionMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSessionPayload) =>
      schedulesApi.updateSession(sessionId, payload),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient, { sessionId });
    },
  });
}

export function useUpdateSessionStatusMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSessionStatusPayload) =>
      schedulesApi.updateSessionStatus(sessionId, payload),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient, { sessionId });
    },
  });
}

export function useUpdatePatternMutation(patternId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePatternPayload) =>
      schedulesApi.updatePattern(patternId, payload),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient, { patternId });
    },
  });
}

export function useConvertToRecurringMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ConvertToRecurringPayload) =>
      schedulesApi.convertToRecurring(sessionId, payload),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient, { sessionId });
    },
  });
}

export function useCreateScheduleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateScheduleInputDto) => schedulesApi.createSchedule(payload),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient);
    },
  });
}

export function useDeleteSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => schedulesApi.deleteSession(sessionId),
    onSuccess: async (_, sessionId) => {
      await refreshScheduleQueries(queryClient, { sessionId });
    },
  });
}

