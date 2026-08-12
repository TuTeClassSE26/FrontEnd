import { HEALTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient, API_BASE_URL } from '../../../services/apiClient';
import type { ApiHealth, PingResponseDto } from '../types/health.types';

export const healthService = {
  apiBaseUrl: API_BASE_URL,

  async getHealth(signal?: AbortSignal): Promise<ApiHealth> {
    const response = await apiClient.get<PingResponseDto>(HEALTH_ENDPOINTS.ping, { signal });
    if (typeof response.data.message !== 'string' || typeof response.data.timestampUtc !== 'string') {
      throw new Error('Phản hồi health check không hợp lệ.');
    }
    return { message: response.data.message, timestampUtc: response.data.timestampUtc };
  },
};

export const getApiHealth = healthService.getHealth;
