import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createLogger, createOperationId } from '../../../services/logger';
import { profileDetailsService } from '../services/profileDetailsService';
import type { UpdateProfileRequest } from '../types/profile.types';
import { profileQueryKey } from './profileQueryKeys';

const logger = createLogger('profile.details');

export function useProfile() {
  return useQuery({ queryKey: profileQueryKey, queryFn: () => profileDetailsService.getProfile(), staleTime: 30_000, retry: 1 });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateProfileRequest) => {
      const operationId = createOperationId('profile-update');
      logger.info('submit', { fields: Object.keys(payload) }, operationId);
      try {
        const result = await profileDetailsService.updateProfile(payload);
        logger.info('success', undefined, operationId);
        return result;
      } catch (error) {
        logger.error('failed', { error }, operationId);
        throw error;
      }
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: profileQueryKey }),
  });
}
