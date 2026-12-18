import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { schedulesApi } from '../api/schedules.api';
import { scheduleQueryKeys } from './scheduleQueryKeys';
import type {
  ConvertToRecurringPayload,
  CreateScheduleInputDto,
  DeleteSessionScope,
  UpdatePatternPayload,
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

/** Class and session counts of the signed-in teacher; the range is [startDate, endDate) as ISO strings. */
export function useTeacherSessionStats(startDate: string, endDate: string) {
  return useQuery({
    queryKey: scheduleQueryKeys.teacherStats(startDate, endDate),
    queryFn: () => schedulesApi.getTeacherSessionStats(startDate, endDate),
    enabled: Boolean(startDate && endDate),
    staleTime: 60 * 1000,
    placeholderData: (previous) => previous,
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

/** Chạy thử sửa lịch lặp ở BE để preview trên lịch khớp đúng kết quả sẽ lưu. */
export function usePatternUpdatePreview(
  patternId: string | null,
  payload: UpdatePatternPayload | null,
) {
  return useQuery({
    queryKey: scheduleQueryKeys.patternPreview(patternId ?? '', payload),
    queryFn: () => schedulesApi.previewPatternUpdate(patternId!, payload!),
    enabled: Boolean(patternId) && Boolean(payload),
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: false,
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
    mutationFn: ({ sessionId, scope = 'Single' }: { sessionId: string; scope?: DeleteSessionScope }) =>
      schedulesApi.deleteSession(sessionId, scope),
    onSuccess: async (_, { sessionId }) => {
      await refreshScheduleQueries(queryClient, { sessionId });
    },
  });
}

