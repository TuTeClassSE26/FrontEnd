import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { ScheduleDetailModal } from '../components/session-detail/ScheduleDetailModal';
import { ScheduleGrid } from '../components/calendar/ScheduleGrid';
import { ScheduleLegend } from '../components/calendar/ScheduleLegend';
import { StudentScheduleHeader } from '../components/calendar/StudentScheduleHeader';
import { useMyScheduleClasses, useScheduleCalendar } from '../hooks/useTeacherSchedules';
import type { ScheduleViewMode } from '../types/schedule.types';
import '../components/calendar/teacherSchedule.css';

export default function StudentSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassId = searchParams.get('classId') || undefined;

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  // Calculate week range (Monday - Sunday)
  const { startDate, endDate, weekDays, dateRangeText } = useMemo(() => {
    const monday = currentDate.startOf('week').add(1, 'day');
    const start = monday.startOf('day');
    const end = monday.add(6, 'day').endOf('day');

    const days = [];
    const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
    for (let i = 0; i < 7; i += 1) {
      const d = monday.add(i, 'day');
      days.push({
        date: d.toDate(),
        dayName: dayNames[i],
        dayNumber: d.date(),
        isToday: d.isSame(dayjs(), 'day'),
        dateIso: d.format('YYYY-MM-DD'),
      });
    }

    const rangeText = `${start.format('DD/MM')} - ${end.format('DD/MM/YYYY')}`;
    return {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      weekDays: days,
      dateRangeText: rangeText,
    };
  }, [currentDate]);

  // Query Backend API
  const classesQuery = useMyScheduleClasses();
  // Lọc lớp chỉ là trạng thái hiển thị, không loại các lớp khác khỏi lịch tuần.
  const calendarQuery = useScheduleCalendar(startDate, endDate);

  const classes = classesQuery.data || [];
  const sessions = calendarQuery.data?.sessions || [];

  const handlePrevRange = () => {
    setCurrentDate((current) => current.subtract(1, 'week'));
  };

  const handleNextRange = () => {
    setCurrentDate((current) => current.add(1, 'week'));
  };

  const handleToday = () => {
    setCurrentDate(dayjs());
  };

  const handleSelectClass = (classId: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (classId) {
          next.set('classId', classId);
        } else {
          next.delete('classId');
        }
        return next;
      },
      { replace: true }
    );
    setIsOpenDrawer(false);
  };

  return (
    <main className="teacher-schedule" aria-label="Giao diện Lịch học của học sinh">
      <div className="teacher-schedule-card-wrapper">
        <StudentScheduleHeader
          selectedClassId={selectedClassId}
          classes={classes}
          isLoadingClasses={classesQuery.isLoading}
          classesError={classesQuery.error instanceof Error ? classesQuery.error : null}
          isOpenDrawer={isOpenDrawer}
          onOpenDrawer={() => setIsOpenDrawer(true)}
          onCloseDrawer={() => setIsOpenDrawer(false)}
          onSelectClass={handleSelectClass}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          dateRangeText={dateRangeText}
          onPrevDateRange={handlePrevRange}
          onNextDateRange={handleNextRange}
          onToday={handleToday}
        />

        <ScheduleGrid
          currentWeekDays={weekDays}
          sessions={sessions}
          selectedClassId={selectedClassId}
          onSelectSession={(sessionId) => setSelectedSessionId(sessionId)}
          isLoading={calendarQuery.isLoading}
          isTeacher={false}
        />

        <ScheduleLegend
          classes={classes}
          selectedClassId={selectedClassId}
          onSelectClass={handleSelectClass}
        />
      </div>

      <ScheduleDetailModal
        sessionId={selectedSessionId}
        onClose={() => setSelectedSessionId(null)}
        isTeacher={false}
      />
    </main>
  );
}
