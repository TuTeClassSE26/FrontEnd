import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createLogger, createOperationId } from '../../../services/logger';
import { sessionsService } from '../services/sessionsService';
import { profileSessionsQueryKey } from './profileQueryKeys';

const logger = createLogger('profile.sessions');

export function useSessions(enabled = true) {
  return useQuery({ queryKey: profileSessionsQueryKey, queryFn: () => sessionsService.getSessions(), staleTime: 15_000, retry: 1, enabled });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const operationId = createOperationId('session-revoke');
      logger.info('revoke.submit', { sessionId }, operationId);
      try { await sessionsService.revokeSession(sessionId); logger.info('revoke.success', { sessionId }, operationId); }
      catch (error) { logger.error('revoke.failed', { sessionId, error }, operationId); throw error; }
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: profileSessionsQueryKey }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const operationId = createOperationId('sessions-revoke-others');
      logger.info('revoke-others.submit', undefined, operationId);
      try { await sessionsService.revokeOtherSessions(); logger.info('revoke-others.success', undefined, operationId); }
      catch (error) { logger.error('revoke-others.failed', { error }, operationId); throw error; }
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: profileSessionsQueryKey }),
  });
}
