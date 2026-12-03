import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { useOpenStudentAssignmentById } from '@/features/assignments';
import { ScheduleDetailModal } from '../components/session-detail/ScheduleDetailModal';
import { ScheduleGrid } from '../components/calendar/ScheduleGrid';
import { StudentScheduleHeader } from '../components/calendar/StudentScheduleHeader';
import { useMyScheduleClasses, useScheduleCalendar, useScheduleSessionDetail } from '../hooks/useSchedules';
import type { ScheduleViewMode } from '../types/schedule.types';
import '../components/calendar/teacherSchedule.css';

function getWeekMonday(d: dayjs.Dayjs): dayjs.Dayjs {
  const day = d.day();
  const diff = day === 0 ? -6 : 1 - day;
  return d.add(diff, 'day').startOf('day');
}

function getWeekDays(currentDate: dayjs.Dayjs) {
  const monday = getWeekMonday(currentDate);
  const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
  const days = [];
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
  return days;
}

function getWeekRangeText(weekDays: Array<{ date: Date }>) {
  if (weekDays.length === 0) return '';
  const first = dayjs(weekDays[0].date);
  const last = dayjs(weekDays[weekDays.length - 1].date);
  return `${first.format('DD/MM')} - ${last.format('DD/MM/YYYY')}`;
}

export default function StudentSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const assignmentOpener = useOpenStudentAssignmentById();
  const selectedClassId = searchParams.get('classId') || undefined;

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const requestedSessionId = searchParams.get('sessionId') || null;
  const requestedSessionQuery = useScheduleSessionDetail(requestedSessionId);

  useEffect(() => {
    if (!requestedSessionId) return;
    if (requestedSessionQuery.isLoading) return;
    if (requestedSessionQuery.data) {
      setCurrentDate(dayjs(requestedSessionQuery.data.startDateTime));
      setSelectedSessionId(requestedSessionQuery.data.sessionId);
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('sessionId');
        return next;
      },
      { replace: true }
    );
  }, [requestedSessionId, requestedSessionQuery.data, requestedSessionQuery.isLoading, setSearchParams]);

  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);
  const dateRangeText = useMemo(() => getWeekRangeText(weekDays), [weekDays]);

  const startDateIso = useMemo(() => {
    if (weekDays.length === 0) return '';
    return dayjs(weekDays[0].date).startOf('day').toISOString();
  }, [weekDays]);

  const endDateIso = useMemo(() => {
    if (weekDays.length === 0) return '';
    return dayjs(weekDays[weekDays.length - 1].date).endOf('day').toISOString();
  }, [weekDays]);

  const classesQuery = useMyScheduleClasses();
  const calendarQuery = useScheduleCalendar(startDateIso, endDateIso, selectedClassId);

  const classes = classesQuery.data || [];
  const sessions = calendarQuery.data?.sessions || [];

  const handlePrevRange = () => setCurrentDate((prev) => prev.subtract(1, 'week'));
  const handleNextRange = () => setCurrentDate((prev) => prev.add(1, 'week'));
  const handleToday = () => setCurrentDate(dayjs());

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
    <main className={`teacher-schedule${isOpenDrawer ? ' has-left-drawer' : ''}`} aria-label="Giao diện Lịch học của học sinh">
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
          isLoading={calendarQuery.isLoading || calendarQuery.isFetching}
          isTeacher={false}
        />
      </div>

      <ScheduleDetailModal
        sessionId={selectedSessionId}
        onClose={() => setSelectedSessionId(null)}
        isTeacher={false}
        onOpenAssignment={assignmentOpener.open}
        openingAssignmentId={assignmentOpener.busyAssignmentId}
      />
    </main>
  );
}
