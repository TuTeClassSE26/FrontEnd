import { apiClient } from '@/services/api/apiClient';
import { scheduleEndpoints } from './scheduleEndpoints';
import type {
  ConvertToRecurringPayload,
  ConvertToRecurringResultDto,
  CreateScheduleInputDto,
  CreateScheduleResponseDto,
  DeleteSessionResultDto,
  MyScheduleClassDto,
  ScheduleCalendarQuery,
  ScheduleCalendarResponse,
  SchedulePatternDetailDto,
  ScheduleSessionDetailDto,
  TeacherSessionStatsDto,
  UpdatePatternPayload,
  UpdatePatternResultDto,
  UpdateSessionPayload,
  UpdateSessionStatusPayload,
} from '../types/schedule.types';

export const schedulesApi = {
  getMyClasses: async (): Promise<MyScheduleClassDto[]> => {
    const response = await apiClient.get<MyScheduleClassDto[]>(scheduleEndpoints.myClasses);
    return response.data;
  },

  getCalendar: async (query: ScheduleCalendarQuery): Promise<ScheduleCalendarResponse> => {
    let startDate = query.startDate;
    let endDate = query.endDate;
    if (startDate && !startDate.includes('T')) {
      startDate = new Date(`${startDate}T00:00:00Z`).toISOString();
    }
    if (endDate && !endDate.includes('T')) {
      endDate = new Date(`${endDate}T23:59:59Z`).toISOString();
    }
    const params = new URLSearchParams({
      startDate,
      endDate,
    });
    if (query.classId) {
      params.append('classId', query.classId);
    }
    const response = await apiClient.get<ScheduleCalendarResponse>(
      `${scheduleEndpoints.calendar}?${params.toString()}`
    );
    return response.data;
  },

  getTeacherSessionStats: async (startDate: string, endDate: string): Promise<TeacherSessionStatsDto> => {
    const params = new URLSearchParams({ startDate, endDate });
    const response = await apiClient.get<TeacherSessionStatsDto>(
      `${scheduleEndpoints.teacherStats}?${params.toString()}`
    );
    return response.data;
  },

  getSessionDetail: async (sessionId: string): Promise<ScheduleSessionDetailDto> => {
    const response = await apiClient.get<ScheduleSessionDetailDto>(
      scheduleEndpoints.sessionDetail(sessionId)
    );
    return response.data;
  },

  getPattern: async (patternId: string): Promise<SchedulePatternDetailDto> => {
    const response = await apiClient.get<SchedulePatternDetailDto>(
      scheduleEndpoints.patternDetail(patternId)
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

  updateSessionStatus: async (
    sessionId: string,
    payload: UpdateSessionStatusPayload
  ): Promise<ScheduleSessionDetailDto> => {
    const response = await apiClient.patch<ScheduleSessionDetailDto>(
      scheduleEndpoints.updateSessionStatus(sessionId),
      payload
    );
    return response.data;
  },

  updatePattern: async (
    patternId: string,
    payload: UpdatePatternPayload
  ): Promise<UpdatePatternResultDto> => {
    const response = await apiClient.put<UpdatePatternResultDto>(
      scheduleEndpoints.updatePattern(patternId),
      payload
    );
    return response.data;
  },

  convertToRecurring: async (
    sessionId: string,
    payload: ConvertToRecurringPayload
  ): Promise<ConvertToRecurringResultDto> => {
    const response = await apiClient.post<ConvertToRecurringResultDto>(
      scheduleEndpoints.convertToRecurring(sessionId),
      payload
    );
    return response.data;
  },

  deleteSession: async (sessionId: string): Promise<DeleteSessionResultDto> => {
    const response = await apiClient.delete<DeleteSessionResultDto>(
      scheduleEndpoints.deleteSession(sessionId)
    );
    return response.data;
  },
};
