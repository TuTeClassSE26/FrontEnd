import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createLogger, createOperationId } from '../../../services/logger';
import { teachingWindowService } from '../services/teachingWindowService';
import type { UpdateTeachingWindowRequest } from '../types/teaching-window.types';
import { profileQueryKey } from './profileQueryKeys';

const logger = createLogger('profile.teaching-window');

// Mutation riêng cho Teacher; Profile flow sử dụng kết quả để đồng bộ lại card UI.
export function useUpdateTeachingWindow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateTeachingWindowRequest) => {
      const operationId = createOperationId('teaching-window-update');
      logger.info('submit', { fields: Object.keys(payload) }, operationId);
      try {
        const result = await teachingWindowService.updateTeachingWindow(payload);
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
