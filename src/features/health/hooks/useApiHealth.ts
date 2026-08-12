import { useQuery } from '@tanstack/react-query';
import { healthService } from '../services/healthService';
import type { HealthController } from '../types/health.types';

export function useApiHealth(): HealthController {
  const query = useQuery({
    queryKey: ['api-health'],
    queryFn: ({ signal }) => healthService.getHealth(signal),
  });

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    data: query.data,
    error: query.error,
    apiBaseUrl: healthService.apiBaseUrl,
  };
}
