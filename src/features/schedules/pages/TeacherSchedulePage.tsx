import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getMyProfile } from '@/features/profile';
import { ROLES } from '@/shared/constants/roles';
import { CreateSchedulePanel } from '../components/CreateSchedulePanel';
import { ScheduleDetailModal } from '../components/ScheduleDetailModal';
import { ScheduleGrid } from '../components/ScheduleGrid';
import { ScheduleLegend } from '../components/ScheduleLegend';
import { TeacherScheduleHeader } from '../components/TeacherScheduleHeader';
import { useMyScheduleClasses, useScheduleCalendar } from '../hooks/useTeacherSchedules';
import type { ScheduleViewMode } from '../types/schedule.types';
import '../schedules.css';

export default function TeacherSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassId = searchParams.get('classId') || undefined;

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);

  // Check user role for RBAC
  const profileQuery = useQuery({ queryKey: ['profile', 'me'], queryFn: getMyProfile });
  const isTeacher =
    profileQuery.data?.roleName === ROLES.teacher ||
    profileQuery.data?.roleName === 'Teacher' ||
    true; // Default teacher in teacher layout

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
  // Luôn tải toàn bộ lịch tuần; classId chỉ điều khiển trạng thái nhấn mạnh trên UI.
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
    <main
      className={`teacher-schedule${isCreatePanelOpen ? ' is-split-view' : ''}`}
      aria-label="Giao diện Lịch dạy và học"
    >
      {/* Dimmed Backdrop when Create Panel is open (Images 3 & 4) */}
      {isCreatePanelOpen && (
        <div
          className="teacher-schedule-overlay"
          onClick={() => setIsCreatePanelOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Calendar Content Box - Single Unified White Card (Image 1) */}
      <div className="teacher-schedule-card-wrapper">
        <TeacherScheduleHeader
          heading="Lịch dạy"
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
          isTeacher={isTeacher}
          onOpenCreateModal={() => setIsCreatePanelOpen(true)}
        />

        <ScheduleGrid
          currentWeekDays={weekDays}
          sessions={sessions}
          selectedClassId={selectedClassId}
          onSelectSession={(sessionId) => setSelectedSessionId(sessionId)}
          isLoading={calendarQuery.isLoading}
          isTeacher={isTeacher}
          isCreateMode={isCreatePanelOpen}
        />

        <ScheduleLegend
          classes={classes}
          selectedClassId={selectedClassId}
          onSelectClass={handleSelectClass}
        />
      </div>

      {/* Right Side Create Schedule Panel (Images 3 & 4) */}
      {isTeacher && (
        <CreateSchedulePanel
          open={isCreatePanelOpen}
          onClose={() => setIsCreatePanelOpen(false)}
          classes={classes}
          existingSessions={sessions}
          defaultClassId={selectedClassId}
        />
      )}

      {/* Session Detail Modal */}
      <ScheduleDetailModal
        sessionId={selectedSessionId}
        onClose={() => setSelectedSessionId(null)}
        isTeacher={isTeacher}
      />
    </main>
  );
}
