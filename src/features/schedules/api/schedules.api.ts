import { apiClient } from '@/services/api/apiClient';
import { scheduleEndpoints } from './scheduleEndpoints';
import type {
  CreateScheduleInputDto,
  CreateScheduleResponseDto,
  MyScheduleClassDto,
  ScheduleCalendarQuery,
  ScheduleCalendarResponse,
  ScheduleSessionDetailDto,
  UpdateSessionPayload,
} from '../types/schedule.types';

export const schedulesApi = {
  getMyClasses: async (): Promise<MyScheduleClassDto[]> => {
    const response = await apiClient.get<MyScheduleClassDto[]>(scheduleEndpoints.myClasses);
    return response.data;
  },

  getCalendar: async (query: ScheduleCalendarQuery): Promise<ScheduleCalendarResponse> => {
    const params = new URLSearchParams({
      startDate: query.startDate,
      endDate: query.endDate,
    });
    if (query.classId) {
      params.append('classId', query.classId);
    }
    const response = await apiClient.get<ScheduleCalendarResponse>(
      `${scheduleEndpoints.calendar}?${params.toString()}`
    );
    return response.data;
  },

  getSessionDetail: async (sessionId: string): Promise<ScheduleSessionDetailDto> => {
    const response = await apiClient.get<ScheduleSessionDetailDto>(
      scheduleEndpoints.sessionDetail(sessionId)
    );
    return response.data;
  },

  createSchedule: async (payload: CreateScheduleInputDto): Promise<CreateScheduleResponseDto> => {
    const response = await apiClient.post<CreateScheduleResponseDto>(
      scheduleEndpoints.create,
      payload
    );
    return response.data;
  },

  updateSession: async (
    sessionId: string,
    payload: UpdateSessionPayload
  ): Promise<ScheduleSessionDetailDto> => {
    const response = await apiClient.patch<ScheduleSessionDetailDto>(
      scheduleEndpoints.updateSession(sessionId),
      payload
    );
    return response.data;
  },
};
