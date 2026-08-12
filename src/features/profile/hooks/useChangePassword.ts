import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createLogger, createOperationId } from '../../../services/logger';
import { changePasswordService } from '../services/changePasswordService';
import type { ChangePasswordRequest } from '../types/password.types';
import { profileSessionsQueryKey } from './profileQueryKeys';

const logger = createLogger('profile.change-password');

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ChangePasswordRequest) => {
      const operationId = createOperationId('change-password');
      logger.info('submit', undefined, operationId);
      try {
        await changePasswordService.changePassword(payload);
        logger.info('success', undefined, operationId);
      } catch (error) {
        logger.error('failed', { error }, operationId);
        throw error;
      }
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: profileSessionsQueryKey }),
  });
}
