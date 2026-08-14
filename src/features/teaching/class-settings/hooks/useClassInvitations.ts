import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../../../../shared/constants/queryKeys';
import { classInvitationService } from '../services/classInvitationService';
import type { CreateInvitationRequest, UpdateInvitationRequest } from '../types/invitation.types';

export function useClassInvitationsQuery(classId: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.teacherClassInvitations(classId ?? ''),
    queryFn: () => classInvitationService.getInvitations(classId!),
    enabled: Boolean(classId),
    staleTime: 1000 * 60 * 2,
  });
}

export function useCreateInvitationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ classId, payload }: { classId: string; payload: CreateInvitationRequest }) =>
      classInvitationService.createInvitation(classId, payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teacherClassInvitations(variables.classId),
      });
    },
  });
}

export function useUpdateInvitationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      classId,
      invitationId,
      payload,
    }: {
      classId: string;
      invitationId: string;
      payload: UpdateInvitationRequest;
    }) => classInvitationService.updateInvitation(classId, invitationId, payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.teacherClassInvitations(variables.classId),
      });
    },
  });
}
