import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schedulesApi } from '../api/schedules.api';
import { scheduleQueryKeys } from './scheduleQueryKeys';
import type { CreateScheduleInputDto, UpdateSessionPayload } from '../types/schedule.types';

export function useMyScheduleClasses() {
  return useQuery({
    queryKey: scheduleQueryKeys.myClasses(),
    queryFn: () => schedulesApi.getMyClasses(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useScheduleCalendar(startDate: string, endDate: string, classId?: string) {
  return useQuery({
    queryKey: scheduleQueryKeys.calendar(startDate, endDate, classId),
    queryFn: () => schedulesApi.getCalendar({ startDate, endDate, classId }),
    enabled: Boolean(startDate && endDate),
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

export function useUpdateSessionMutation(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSessionPayload) =>
      schedulesApi.updateSession(sessionId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.sessionDetail(sessionId) });
      void queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.all });
    },
  });
}

export function useCreateScheduleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateScheduleInputDto) => schedulesApi.createSchedule(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.all });
    },
  });
}
