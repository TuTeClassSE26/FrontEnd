import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createLogger, createOperationId } from '../../../services/logger';
import { teacherBankService } from '../services/teacherBankService';
import type { UpdateTeacherBankRequest } from '../types/bank.types';
import { profileQueryKey } from './profileQueryKeys';

const logger = createLogger('profile.teacher-bank');

export function useUpdateTeacherBank() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateTeacherBankRequest) => {
      const operationId = createOperationId('teacher-bank-update');
      logger.info('submit', { fields: Object.keys(payload) }, operationId);
      try {
        const result = await teacherBankService.updateTeacherBank(payload);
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
