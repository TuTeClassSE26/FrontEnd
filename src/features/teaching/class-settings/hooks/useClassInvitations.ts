import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../../../../shared/constants/queryKeys';
import { classInvitationService } from '../services/classInvitationService';
import type {
  ClassInvitationDto,
  ClassInvitationsListDto,
  CreateInvitationRequest,
  UpdateInvitationRequest,
} from '../types/invitation.types';

function upsertInvitation(
  current: ClassInvitationsListDto | undefined,
  invitation: ClassInvitationDto,
): ClassInvitationsListDto {
  if (!current) {
    return {
      classId: invitation.classId,
      className: '',
      items: [invitation],
    };
  }

  const exists = current.items.some((item) => item.invitationId === invitation.invitationId);
  return {
    ...current,
    items: exists
      ? current.items.map((item) => (
          item.invitationId === invitation.invitationId ? invitation : item
        ))
      : [invitation, ...current.items],
  };
}

async function refreshInvitationQueries(queryClient: QueryClient, classId: string) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.teacherClassInvitations(classId),
    }),
    queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.teacherClassActiveInvitation(classId),
    }),
  ]);
}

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
    onSuccess: async (invitation, variables) => {
      queryClient.setQueryData<ClassInvitationsListDto>(
        QUERY_KEYS.teacherClassInvitations(variables.classId),
        (current) => upsertInvitation(current, invitation),
      );
      await refreshInvitationQueries(queryClient, variables.classId);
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
    onSuccess: async (invitation, variables) => {
      queryClient.setQueryData<ClassInvitationsListDto>(
        QUERY_KEYS.teacherClassInvitations(variables.classId),
        (current) => upsertInvitation(current, invitation),
      );
      await refreshInvitationQueries(queryClient, variables.classId);
    },
  });
}
