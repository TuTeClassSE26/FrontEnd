import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attendanceApi } from '../api/attendance.api';
import type { SaveAttendance } from '../types/attendance.types';

export const attendanceKeys = {
  sheet: (id: string) => ['schedules', 'attendance', 'teacher', id] as const,
  mine: (id: string) => ['schedules', 'attendance', 'student', id] as const,
};
// Auth login/logout already clears the QueryClient; teacher and student caches are distinct.
export function useSessionAttendance(id: string) {
  return useQuery({ queryKey: attendanceKeys.sheet(id), queryFn: () => attendanceApi.sheet(id),
    refetchInterval: q => {
      const sheet = q.state.data;
      if (!sheet) return false;
      if (!sheet.hasOpened && (sheet.lockReason === 'NeverOpened' || sheet.lockReason === 'NotStarted')) {
        if (sheet.lockReason === 'NeverOpened') return 2000;
        const elapsedSinceResponse = Math.max(0, Date.now() - q.state.dataUpdatedAt);
        const millisecondsUntilStart = Date.parse(sheet.startDateTime)
          - Date.parse(sheet.serverNow) - elapsedSinceResponse;
        return millisecondsUntilStart > 0 ? Math.max(250, millisecondsUntilStart + 100) : 1000;
      }
      return 30000;
    } });
}
export function useMyAttendance(id: string) {
  return useQuery({ queryKey: attendanceKeys.mine(id), queryFn: () => attendanceApi.mine(id),
    refetchInterval: q => q.state.data?.isFinal ? false : 30000 });
}
export function useSaveAttendance(id: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (body: SaveAttendance) => attendanceApi.save(id, body),
    onSuccess: sheet => { client.setQueryData(attendanceKeys.sheet(id), sheet); } });
}
export function useAttendanceNow(serverNow?: string, receivedAt?: number) {
  const [tick, setTick] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return serverNow && receivedAt ? Date.parse(serverNow) + Math.max(0, tick - receivedAt) : tick;
}
