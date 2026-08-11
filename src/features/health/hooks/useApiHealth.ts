import { useQuery } from '@tanstack/react-query';
import { healthService } from '../services/healthService';

export function useApiHealth() {
  const query = useQuery({
    queryKey: ['api-health'],
    queryFn: ({ signal }) => healthService.getHealth(signal),
  });

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    data: query.data,
    error: query.error,
    apiBaseUrl: healthService.apiBaseUrl,
  } as const;
}
