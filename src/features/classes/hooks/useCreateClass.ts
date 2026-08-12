import { useMutation, useQuery } from '@tanstack/react-query';
import { createClassService } from '../services/createClassService';
import type { CreateClassCommand } from '../types/create-class.types';

export const createClassOptionsQueryKey = ['classes', 'create-options'] as const;

export function useCreateClassOptions(enabled = true) {
  return useQuery({
    queryKey: createClassOptionsQueryKey,
    queryFn: () => createClassService.getOptions(),
    enabled,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

export function useUploadClassImage() {
  return useMutation({ mutationFn: (file: File) => createClassService.uploadImage(file) });
}

export function useCreateClass() {
  return useMutation({ mutationFn: (command: CreateClassCommand) => createClassService.create(command) });
}

export function useCreateClassInvitation() {
  return useMutation({
    mutationFn: ({ classId, request }: { classId: string; request: { maxUses: number | null; expiresAt: string | null } }) =>
      createClassService.createInvitation(classId, request),
  });
}
