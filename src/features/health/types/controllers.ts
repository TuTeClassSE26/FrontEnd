import type { ApiHealth } from './models';

export interface HealthController {
  status: 'loading' | 'error' | 'ready';
  data?: ApiHealth;
  error: Error | null;
  apiBaseUrl: string;
}
