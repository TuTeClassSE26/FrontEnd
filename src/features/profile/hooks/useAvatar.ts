import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createLogger, createOperationId } from '../../../shared/services/logger';
import { avatarService } from '../services/avatarService';
import { profileQueryKey } from './profileQueryKeys';

const logger = createLogger('profile.avatar');

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const operationId = createOperationId('avatar-upload');
      logger.info('submit', { mimeType: file.type, sizeBytes: file.size }, operationId);
      try {
        const result = await avatarService.uploadAvatar(file);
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
