import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../../../../shared/constants/queryKeys';
import { classSettingsService } from '../services/classSettingsService';
import type { UpdateClassSettingsRequest } from '../types/class-settings.types';

export function classSettingsQueryKey(classId: string) {
  return ['teaching', 'class-settings', classId] as const;
}

export function useClassSettingsQuery(classId: string | undefined) {
  return useQuery({
    queryKey: classSettingsQueryKey(classId || ''),
    queryFn: () => classSettingsService.getClassSettings(classId || ''),
    enabled: Boolean(classId),
  });
}

export function useUpdateClassSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, request }: { classId: string; request: UpdateClassSettingsRequest }) =>
      classSettingsService.updateClassSettings(classId, request),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(classSettingsQueryKey(variables.classId), data);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teacherClassesMine });
    },
  });
}

export function useDeleteClassMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (classId: string) => classSettingsService.deleteClass(classId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teacherClassesMine });
    },
  });
}
