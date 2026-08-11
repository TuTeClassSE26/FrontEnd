import { useQuery } from '@tanstack/react-query';
import { getApiHealth } from '../services/apiClient';

export function useApiHealth() {
  const query = useQuery({
    queryKey: ['api-health'],
    queryFn: ({ signal }) => getApiHealth(signal),
  });

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    data: query.data,
    error: query.error,
  } as const;
}
