import { apiClient, API_BASE_URL } from '../../../../services/apiClient';
import { HEALTH_ENDPOINTS } from '../../../../shared/constants/endpoints';
import type { PingResponseDto } from '../types/dto/ping.dto';

export const healthService = {
  apiBaseUrl: API_BASE_URL,
  async getHealth(signal?: AbortSignal): Promise<PingResponseDto> {
    const response = await apiClient.get<PingResponseDto>(HEALTH_ENDPOINTS.ping, { signal });
    return response.data;
  },
};
