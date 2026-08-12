export type { PingResponse as PingResponseDto } from '../../../shared/api/generated/health.schema';

export interface ApiHealth {
  message: string;
  timestampUtc: string;
}

export interface HealthController {
  status: 'loading' | 'error' | 'ready';
  data?: ApiHealth;
  error: Error | null;
  apiBaseUrl: string;
}
