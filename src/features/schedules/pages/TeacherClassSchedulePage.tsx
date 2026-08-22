import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { message } from 'antd';
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage';
import { getMyProfile } from '@/features/profile';
import { ROLES } from '@/shared/constants/roles';
import { CreateSchedulePanel, type AddedGridCellEvent } from '../components/create/CreateSchedulePanel';
import { EditSessionModal } from '../components/edit/EditSessionModal';
import { ScheduleDetailModal } from '../components/session-detail/ScheduleDetailModal';
import { ScheduleGrid } from '../components/calendar/ScheduleGrid';
import { ScheduleLegend } from '../components/calendar/ScheduleLegend';
import { TeacherScheduleHeader } from '../components/calendar/TeacherScheduleHeader';
import { scheduleQueryKeys } from '../hooks/scheduleQueryKeys';
import {
  useDeleteSessionMutation,
  useMyScheduleClasses,
  useScheduleCalendar,
  useScheduleSessionDetail,
} from '../hooks/useTeacherSchedules';
import type { ScheduleSessionDto, ScheduleViewMode } from '../types/schedule.types';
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

  const deleteSessionMutation = useDeleteSessionMutation();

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

  function closeSidePanel() {
    setIsCreatePanelOpen(false);
    setDraftSessions([]);
    setAddedGridCellEvent(null);
    closeEditSessionPanel();
  }

  function closeEditSessionPanel() {
    setIsEditSessionOpen(false);
    setEditingSessionId(null);
  }

  async function handleDeleteSession(sessionId: string) {
    try {
      await deleteSessionMutation.mutateAsync(sessionId);
      message.success('Đã xóa buổi học!');
      if (selectedSessionId === sessionId) setSelectedSessionId(null);
      if (editingSessionId === sessionId) closeEditSessionPanel();
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể xóa buổi học. Vui lòng thử lại.'));
    }
  }

  function handleEditSessionSuccess(savedDate: Dayjs) {
    if (savedDate.isValid()) {
      const monday = currentDate.startOf('week').add(1, 'day');
      const weekStart = monday.startOf('day');
      const weekEnd = monday.add(6, 'day').endOf('day');
      if (savedDate.isBefore(weekStart, 'day') || savedDate.isAfter(weekEnd, 'day')) {
        setCurrentDate(savedDate);
      }
    }
    closeEditSessionPanel();
  }

  const [draftSessions, setDraftSessions] = useState<ScheduleSessionDto[]>([]);
  const [addedGridCellEvent, setAddedGridCellEvent] = useState<AddedGridCellEvent | null>(null);

  const [createPanelInitialDate, setCreatePanelInitialDate] = useState<string | undefined>(undefined);
  const [createPanelInitialHour, setCreatePanelInitialHour] = useState<number | undefined>(undefined);

  const handleOpenCreatePanel = () => {
    setCreatePanelInitialDate(undefined);
    setCreatePanelInitialHour(undefined);
    setAddedGridCellEvent(null);
    closeEditSessionPanel();
    setIsCreatePanelOpen(true);
  };

  const sessionDurationMins = useMemo(() => {
    const classSessions = sessions.filter((s) => s.classId === classId);
    if (classSessions.length > 0) {
      const sStart = dayjs(classSessions[0].startDateTime);
      const sEnd = dayjs(classSessions[0].endDateTime);
      const diff = sEnd.diff(sStart, 'minute');
      if (diff > 0) return diff;
    }
    return 90; // Default session duration 90 minutes (1h30m)
  }, [sessions, classId]);

  const handleGridCellClick = (dateIso: string, hour: number) => {
    const cellDateTime = dayjs(`${dateIso} ${String(hour).padStart(2, '0')}:00`, 'YYYY-MM-DD HH:mm');
    if (cellDateTime.isBefore(dayjs(), 'minute')) {
      message.warning('Không thể tạo lịch học cho thời gian đã qua trong quá khứ.');
      return;
    }

    let finalStartMins = hour * 60;
    const allSessions = [
      ...sessions.filter((s) => s.startDateTime.slice(0, 10) === dateIso),
      ...draftSessions.filter((s) => s.startDateTime.slice(0, 10) === dateIso),
    ];

    const overlappingSession = allSessions.find((s) => {
      const sStart = dayjs(s.startDateTime);
      const sEnd = dayjs(s.endDateTime);
      const startMins = sStart.hour() * 60 + sStart.minute();
      const endMins = sEnd.hour() * 60 + sEnd.minute();
      return finalStartMins >= startMins && finalStartMins < endMins;
    });

    if (overlappingSession) {
      const sStart = dayjs(overlappingSession.startDateTime);
      const sEnd = dayjs(overlappingSession.endDateTime);
      const endMins = sEnd.hour() * 60 + sEnd.minute();

      finalStartMins = endMins;

      const sessionStartStr = `${String(sStart.hour()).padStart(2, '0')}:${String(sStart.minute()).padStart(2, '0')}`;
      const sessionEndStr = `${String(sEnd.hour()).padStart(2, '0')}:${String(sEnd.minute()).padStart(2, '0')}`;
      const adjStartStr = `${String(Math.floor(finalStartMins / 60)).padStart(2, '0')}:${String(finalStartMins % 60).padStart(2, '0')}`;
      const clickedHourStr = `${String(hour).padStart(2, '0')}:00`;

      message.info(
        `Khung giờ ${clickedHourStr} bị trùng với buổi học đã có (${sessionStartStr} - ${sessionEndStr}). Hệ thống đã tự động điều chỉnh giờ bắt đầu sang ${adjStartStr}.`
      );
    }

    const finalEndMins = finalStartMins + sessionDurationMins;

    const finalStartHour = Math.floor(finalStartMins / 60) % 24;
    const finalStartMin = finalStartMins % 60;
    const finalEndHour = Math.floor(finalEndMins / 60) % 24;
    const finalEndMin = finalEndMins % 60;

    setCreatePanelInitialDate(dateIso);
    setCreatePanelInitialHour(finalStartHour);

    setAddedGridCellEvent({
      dateIso,
      startHour: finalStartHour,
      startMinute: finalStartMin,
      endHour: finalEndHour,
      endMinute: finalEndMin,
      timestamp: Date.now(),
    });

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
          draftSessions={draftSessions}
          selectedClassId={classId}
          onSelectSession={setSelectedSessionId}
          isLoading={calendarQuery.isLoading || calendarQuery.isFetching}
          isTeacher={isTeacher}
          isCreateMode={isCreatePanelOpen}
          onEditSession={handleOpenEditFlow}
          onDeleteSession={handleDeleteSession}
          onGridCellClick={handleGridCellClick}
        />
      </div>

      {isTeacher && isCreatePanelOpen && (
        <CreateSchedulePanel
          open={isCreatePanelOpen}
          onClose={closeSidePanel}
          classes={classes}
          existingSessions={sessions}
          defaultClassId={classId}
          defaultStartDate={weekDays[0]?.dateIso}
          initialDateIso={createPanelInitialDate}
          initialHour={createPanelInitialHour}
          addedGridCell={addedGridCellEvent}
          onDraftSessionsChange={setDraftSessions}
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
        onClose={closeEditSessionPanel}
        onSuccess={handleEditSessionSuccess}
      />
    </main>
  );
}
