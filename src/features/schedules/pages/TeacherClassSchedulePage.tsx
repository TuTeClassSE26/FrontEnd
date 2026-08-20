import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { getMyProfile } from '@/features/profile';
import { ROLES } from '@/shared/constants/roles';
import { CreateSchedulePanel } from '../components/create/CreateSchedulePanel';
import { EditSessionModal } from '../components/edit/EditSessionModal';
import { ScheduleDetailModal } from '../components/session-detail/ScheduleDetailModal';
import { ScheduleGrid } from '../components/calendar/ScheduleGrid';
import { ScheduleLegend } from '../components/calendar/ScheduleLegend';
import { TeacherScheduleHeader } from '../components/calendar/TeacherScheduleHeader';
import { scheduleQueryKeys } from '../hooks/scheduleQueryKeys';
import { useMyScheduleClasses, useScheduleCalendar, useScheduleSessionDetail } from '../hooks/useTeacherSchedules';
import type { ScheduleViewMode } from '../types/schedule.types';
import '../components/calendar/teacherSchedule.css';

export default function TeacherClassSchedulePage() {
  const queryClient = useQueryClient();
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [isEditSessionOpen, setIsEditSessionOpen] = useState(false);

  const profileQuery = useQuery({ queryKey: ['profile', 'me'], queryFn: getMyProfile });
  const isTeacher =
    profileQuery.data?.roleName === ROLES.teacher ||
    profileQuery.data?.roleName === 'Teacher' ||
    true;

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

  const classesQuery = useMyScheduleClasses();
  const calendarQuery = useScheduleCalendar(startDate, endDate);

  const classes = classesQuery.data || [];
  const sessions = calendarQuery.data?.sessions || [];
  const editingSessionQuery = useScheduleSessionDetail(editingSessionId);

  const handlePrevRange = () => {
    setCurrentDate((current) => current.subtract(1, 'week'));
  };

  const handleNextRange = () => {
    setCurrentDate((current) => current.add(1, 'week'));
  };

  const handleToday = () => {
    setCurrentDate(dayjs());
  };

  const handleSelectClass = (selectedId: string) => {
    if (selectedId) {
      navigate(`/classes/${encodeURIComponent(selectedId)}/schedules`);
    } else {
      navigate('/teacher/schedules');
    }
    setIsOpenDrawer(false);
  };

  function closeEditSessionPanel() {
    setIsEditSessionOpen(false);
    setEditingSessionId(null);
  }

  function closeSidePanel() {
    setIsCreatePanelOpen(false);
    closeEditSessionPanel();
  }

  async function handleEditSessionSuccess(savedDate: Dayjs) {
    await queryClient.refetchQueries({ queryKey: scheduleQueryKeys.calendars() });

    const monday = currentDate.startOf('week').add(1, 'day');
    const weekStart = monday.startOf('day');
    const weekEnd = monday.add(6, 'day').endOf('day');
    if (savedDate.isBefore(weekStart, 'day') || savedDate.isAfter(weekEnd, 'day')) {
      setCurrentDate(savedDate);
    }
    closeEditSessionPanel();
  }

  const handleOpenCreatePanel = () => {
    closeEditSessionPanel();
    setIsCreatePanelOpen(true);
  };

  const handleOpenEditFlow = (sessionId: string) => {
    setSelectedSessionId(null);
    setIsCreatePanelOpen(false);
    setEditingSessionId(sessionId);
    setIsEditSessionOpen(true);
  };

  const isSidePanelOpen = isCreatePanelOpen || isEditSessionOpen;

  return (
    <main
      className={`teacher-schedule${isSidePanelOpen ? ' is-split-view' : ''}`}
      aria-label="Giao diện Lịch dạy theo lớp"
    >
      {isSidePanelOpen && (
        <div
          className="teacher-schedule-overlay"
          onClick={closeSidePanel}
          aria-hidden="true"
        />
      )}

      <div className="teacher-schedule-card-wrapper">
        <TeacherScheduleHeader
          heading="Lịch dạy"
          selectedClassId={classId}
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
          onOpenCreateModal={handleOpenCreatePanel}
        />

        <ScheduleGrid
          currentWeekDays={weekDays}
          sessions={sessions}
          selectedClassId={classId}
          onSelectSession={setSelectedSessionId}
          isLoading={calendarQuery.isLoading || calendarQuery.isFetching}
          isTeacher={isTeacher}
          isCreateMode={isCreatePanelOpen}
          onEditSession={handleOpenEditFlow}
        />

        <ScheduleLegend
          classes={classes}
          selectedClassId={classId}
          onSelectClass={handleSelectClass}
        />
      </div>

      {isTeacher && isCreatePanelOpen && (
        <CreateSchedulePanel
          open={isCreatePanelOpen}
          onClose={() => setIsCreatePanelOpen(false)}
          classes={classes}
          existingSessions={sessions}
          defaultClassId={classId}
        />
      )}

      <ScheduleDetailModal
        sessionId={selectedSessionId}
        onClose={() => setSelectedSessionId(null)}
        isTeacher={isTeacher}
      />

      <EditSessionModal
        open={isEditSessionOpen}
        session={editingSessionQuery.data ?? null}
        existingSessions={sessions}
        onClose={closeEditSessionPanel}
        onSuccess={handleEditSessionSuccess}
      />
    </main>
  );
}
