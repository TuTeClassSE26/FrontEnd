import { apiClient } from '@/services/api/apiClient';
import type { AttendanceSheet, MyAttendance, SaveAttendance } from '../types/attendance.types';
const endpoint = (id: string) => `/api/schedules/sessions/${encodeURIComponent(id)}/attendance`;
export const attendanceApi = {
  sheet: async (id: string) => (await apiClient.get<AttendanceSheet>(endpoint(id))).data,
  save: async (id: string, body: SaveAttendance) => (await apiClient.put<AttendanceSheet>(endpoint(id), body)).data,
  mine: async (id: string) => (await apiClient.get<MyAttendance>(`${endpoint(id)}/me`)).data,
};
