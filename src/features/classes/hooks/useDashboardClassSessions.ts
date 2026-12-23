import { useQuery } from '@tanstack/react-query'
import { attendanceApi, attendanceKeys } from '@/features/attendance'
import { useScheduleCalendar } from '@/features/schedules'
import type { DashboardRange } from '../utils/teacherDashboard.utils'

/** Lịch của một lớp trong kỳ đang lọc; chỉ tải khi popup đang mở. */
export function useDashboardClassSessions(classId: string | null, range: DashboardRange) {
  return useScheduleCalendar(range.start, range.end, classId ?? undefined, Boolean(classId))
}

/** Bảng điểm danh của một buổi; chỉ gọi khi giáo viên mở rộng buổi đó. */
export function useDashboardSessionAttendance(sessionId: string) {
  return useQuery({
    queryKey: attendanceKeys.sheet(sessionId),
    queryFn: () => attendanceApi.sheet(sessionId),
    staleTime: 30_000,
  })
}
