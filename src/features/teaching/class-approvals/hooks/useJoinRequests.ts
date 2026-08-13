import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { joinRequestsService } from '../services/joinRequestsService';
import type { JoinRequestsQuery } from '../types/join-requests.types';

export function joinRequestsQueryKey(classId: string, q?: string, page?: number, pageSize?: number) {
  return ['teaching', 'class-approvals', classId, { q: q || '', page: page || 1, pageSize: pageSize || 20 }] as const;
}

export function useJoinRequestsQuery(query: JoinRequestsQuery) {
  return useQuery({
    queryKey: joinRequestsQueryKey(query.classId, query.q, query.page, query.pageSize),
    queryFn: () => joinRequestsService.getJoinRequests(query),
    enabled: Boolean(query.classId),
  });
}

/**
 * The Backend returns only pending join requests from this endpoint.  Fetching
 * one item is therefore enough for consumers that only need the pending count.
 */
export function usePendingJoinRequestsCountQuery(classId: string | null | undefined) {
  return useQuery({
    queryKey: joinRequestsQueryKey(classId ?? '', undefined, 1, 1),
    queryFn: () => joinRequestsService.getJoinRequests({ classId: classId!, page: 1, pageSize: 1 }),
    enabled: Boolean(classId),
  });
}

export function useApproveJoinRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, studentId }: { classId: string; studentId: string }) =>
      joinRequestsService.approveJoinRequest(classId, studentId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['teaching', 'class-approvals', variables.classId],
      });
    },
  });
}

export function useRejectJoinRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, studentId }: { classId: string; studentId: string }) =>
      joinRequestsService.rejectJoinRequest(classId, studentId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['teaching', 'class-approvals', variables.classId],
      });
    },
  });
}
