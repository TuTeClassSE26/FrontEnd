import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { message } from 'antd';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import { getMyProfile } from '@/features/profile';
import { ROLES } from '@/shared/constants/roles';
import {
  CreateSchedulePanel,
  type AddedGridCellEvent,
} from '../components/create/CreateSchedulePanel';
import { EditSessionModal } from '../components/edit/EditSessionModal';
import type { CalendarEditPreview } from '../types/scheduleEdit.types';
import { ScheduleDetailModal } from '../components/session-detail/ScheduleDetailModal';
import { SessionStatusDialog } from '../components/session-detail/SessionStatusDialog';
import { ScheduleGrid } from '../components/calendar/ScheduleGrid';
import { TeacherScheduleHeader } from '../components/calendar/TeacherScheduleHeader';
import {
  useDeleteSessionMutation,
  useMyScheduleClasses,
  useScheduleCalendar,
  useScheduleSessionDetail,
} from '../hooks/useTeacherSchedules';
import type {
  ScheduleSessionDto,
  ScheduleViewMode,
  UpdatePatternResultDto,
} from '../types/schedule.types';
import type { SessionStatusDialogMode } from '../types/sessionDetail.types';
import {
  getScheduleLocalDateIso,
  parseUtcToScheduleDayjs,
} from '../utils/scheduleDateTime.utils';
import { formatPatternUpdateSuccess } from '../utils/patternUpdateResult.utils';
import { getScheduleApiErrorMessage } from '../utils/scheduleError.utils';
import '../components/calendar/teacherSchedule.css';

export default function TeacherSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassId = searchParams.get('classId') || undefined;

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [isEditSessionOpen, setIsEditSessionOpen] = useState(false);
  const [isEditDirty, setIsEditDirty] = useState(false);
  const [calendarSlot, setCalendarSlot] = useState<{
    dateIso: string;
    startHour: number;
  } | null>(null);
  const [editPreview, setEditPreview] = useState<CalendarEditPreview | null>(
    null,
  );
  const [isCalendarSlotSelectionEnabled, setIsCalendarSlotSelectionEnabled] =
    useState(false);
  const [statusDialog, setStatusDialog] = useState<{
    sessionId: string;
    mode: SessionStatusDialogMode;
  } | null>(null);

  const profileQuery = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: getMyProfile,
  });
  const isTeacher =
    profileQuery.data?.roleName === ROLES.teacher ||
    profileQuery.data?.roleName === 'Teacher' ||
    true;

  const deleteSessionMutation = useDeleteSessionMutation();

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteSessionMutation.mutateAsync(sessionId);
      message.success('Đã xóa buổi học thành công!');
    } catch (err) {
      const errorMessage = getScheduleApiErrorMessage(
        err,
        'Xóa buổi học thất bại.',
      );
      message.error(errorMessage);
    }
  };

  const { startDate, endDate, weekDays, dateRangeText } = useMemo(() => {
    const monday = currentDate.startOf('week').add(1, 'day');
    const start = monday.startOf('day');
    const end = monday.add(6, 'day').endOf('day');

    const days = [];
    const dayNames = [
      'Thứ 2',
      'Thứ 3',
      'Thứ 4',
      'Thứ 5',
      'Thứ 6',
      'Thứ 7',
      'Chủ nhật',
    ];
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
      { replace: true },
    );
    setIsOpenDrawer(false);
  };

  function closeEditSessionPanel() {
    setIsEditDirty(false);
    setIsEditSessionOpen(false);
    setEditingSessionId(null);
    setCalendarSlot(null);
    setEditPreview(null);
    setIsCalendarSlotSelectionEnabled(false);
  }

  function requestCloseEditSessionPanel(afterClose = closeEditSessionPanel) {
    const discard = () => {
      setIsEditDirty(false);
      afterClose();
    };
    if (!isEditSessionOpen || !isEditDirty) {
      discard();
      return;
    }
    void confirmDialog({
      type: 'danger',
      title: 'Bỏ thay đổi chưa lưu?',
      content: 'Các thay đổi trong lịch chưa được lưu sẽ bị mất.',
      confirmText: 'Bỏ thay đổi',
      cancelText: 'Tiếp tục chỉnh sửa',
      onConfirm: discard,
    });
  }

  function closeSidePanel() {
    const closeAll = () => {
      setIsCreatePanelOpen(false);
      setDraftSessions([]);
      setAddedGridCellEvent(null);
      closeEditSessionPanel();
    };
    if (isEditSessionOpen) requestCloseEditSessionPanel(closeAll);
    else closeAll();
  }

  function handleEditSessionSuccess(
    savedDate: Dayjs,
    patternResult?: UpdatePatternResultDto,
  ) {
    const monday = currentDate.startOf('week').add(1, 'day');
    const weekStart = monday.startOf('day');
    const weekEnd = monday.add(6, 'day').endOf('day');
    if (
      savedDate.isBefore(weekStart, 'day') ||
      savedDate.isAfter(weekEnd, 'day')
    ) {
      setCurrentDate(savedDate);
    }
    if (patternResult)
      message.success(formatPatternUpdateSuccess(patternResult));
    closeEditSessionPanel();
  }

  const [draftSessions, setDraftSessions] = useState<ScheduleSessionDto[]>([]);
  const [addedGridCellEvent, setAddedGridCellEvent] =
    useState<AddedGridCellEvent | null>(null);

  const [createPanelInitialDate, setCreatePanelInitialDate] = useState<
    string | undefined
  >(undefined);
  const [createPanelInitialHour, setCreatePanelInitialHour] = useState<
    number | undefined
  >(undefined);

  const handleOpenCreatePanel = () => {
    const openCreatePanel = () => {
      setCreatePanelInitialDate(undefined);
      setCreatePanelInitialHour(undefined);
      setAddedGridCellEvent(null);
      closeEditSessionPanel();
      setIsCreatePanelOpen(true);
    };
    if (isEditSessionOpen) requestCloseEditSessionPanel(openCreatePanel);
    else openCreatePanel();
  };

  function openEditSession(sessionId: string) {
    const openEditor = () => {
      setSelectedSessionId(null);
      setIsCreatePanelOpen(false);
      closeEditSessionPanel();
      setEditingSessionId(sessionId);
      setIsEditSessionOpen(true);
    };
    if (isEditSessionOpen) requestCloseEditSessionPanel(openEditor);
    else openEditor();
  }

  function handleMoveSlotClick(dateIso: string, startHour: number) {
    setCalendarSlot({ dateIso, startHour });
  }

  const sessionDurationMins = useMemo(() => {
    const targetClassId = selectedClassId || classes[0]?.classId;
    const classSessions = sessions.filter((s) => s.classId === targetClassId);
    if (classSessions.length > 0) {
      const sStart = dayjs(classSessions[0].startDateTime);
      const sEnd = dayjs(classSessions[0].endDateTime);
      const diff = sEnd.diff(sStart, 'minute');
      if (diff > 0) return diff;
    }
    return 90; // Default session duration 90 minutes (1h30m)
  }, [sessions, selectedClassId, classes]);

  const handleGridCellClick = (dateIso: string, hour: number) => {
    const cellDateTime = dayjs(
      `${dateIso} ${String(hour).padStart(2, '0')}:00`,
      'YYYY-MM-DD HH:mm',
    );
    if (cellDateTime.isBefore(dayjs(), 'minute')) {
      message.warning(
        'Không thể tạo lịch học cho thời gian đã qua trong quá khứ.',
      );
      return;
    }

    let finalStartMins = hour * 60;
    const allSessions = [
      ...sessions.filter(
        (s) => getScheduleLocalDateIso(s.startDateTime) === dateIso,
      ),
      ...draftSessions.filter(
        (s) => getScheduleLocalDateIso(s.startDateTime) === dateIso,
      ),
    ];

    const overlappingSession = allSessions.find((s) => {
      const sStart = parseUtcToScheduleDayjs(s.startDateTime);
      const sEnd = parseUtcToScheduleDayjs(s.endDateTime);
      const startMins = sStart.hour() * 60 + sStart.minute();
      const endMins = sEnd.hour() * 60 + sEnd.minute();
      return finalStartMins >= startMins && finalStartMins < endMins;
    });

    if (overlappingSession) {
      const sStart = parseUtcToScheduleDayjs(overlappingSession.startDateTime);
      const sEnd = parseUtcToScheduleDayjs(overlappingSession.endDateTime);
      const endMins = sEnd.hour() * 60 + sEnd.minute();

      finalStartMins = endMins;

      const sessionStartStr = `${String(sStart.hour()).padStart(2, '0')}:${String(sStart.minute()).padStart(2, '0')}`;
      const sessionEndStr = `${String(sEnd.hour()).padStart(2, '0')}:${String(sEnd.minute()).padStart(2, '0')}`;
      const adjStartStr = `${String(Math.floor(finalStartMins / 60)).padStart(2, '0')}:${String(finalStartMins % 60).padStart(2, '0')}`;
      const clickedHourStr = `${String(hour).padStart(2, '0')}:00`;

      message.info(
        `Khung giờ ${clickedHourStr} bị trùng với buổi học đã có (${sessionStartStr} - ${sessionEndStr}). Hệ thống đã tự động điều chỉnh giờ bắt đầu sang ${adjStartStr}.`,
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

  const handleOpenEditFlow = (sessionId: string) => openEditSession(sessionId);

  const isSidePanelOpen = isCreatePanelOpen || isEditSessionOpen;

  return (
    <main
      className={`teacher-schedule${isOpenDrawer ? ' has-left-drawer' : ''}${isSidePanelOpen ? ' is-split-view' : ''}`}
      aria-label="Giao diện Lịch dạy và học"
    >
      <div className="teacher-schedule-card-wrapper">
        <TeacherScheduleHeader
          heading="Lịch dạy"
          selectedClassId={selectedClassId}
          classes={classes}
          isLoadingClasses={classesQuery.isLoading}
          classesError={
            classesQuery.error instanceof Error ? classesQuery.error : null
          }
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
          selectedClassId={selectedClassId}
          onSelectSession={setSelectedSessionId}
          isLoading={calendarQuery.isLoading || calendarQuery.isFetching}
          isTeacher={isTeacher}
          isCreateMode={isCreatePanelOpen}
          isMoveMode={isCalendarSlotSelectionEnabled}
          movingSessionId={
            isCalendarSlotSelectionEnabled ? editingSessionId : null
          }
          movingPatternId={
            editPreview?.scope === 'pattern'
              ? editingSessionQuery.data?.patternId
              : null
          }
          moveEffectiveFrom={
            editPreview?.scope === 'pattern'
              ? editingSessionQuery.data?.startDateTime
              : null
          }
          moveScope={editPreview?.scope ?? null}
          movePreviews={editPreview?.slots}
          onEditSession={handleOpenEditFlow}
          onDeleteSession={handleDeleteSession}
          onMarkSessionCancelled={(sessionId) =>
            setStatusDialog({ sessionId, mode: 'cancel' })
          }
          onRestoreSession={(sessionId) =>
            setStatusDialog({ sessionId, mode: 'restore' })
          }
          onGridCellClick={handleGridCellClick}
          onMoveSlotClick={handleMoveSlotClick}
        />
      </div>

      {isTeacher && isCreatePanelOpen && (
        <CreateSchedulePanel
          open={isCreatePanelOpen}
          onClose={closeSidePanel}
          classes={classes}
          existingSessions={sessions}
          defaultClassId={selectedClassId}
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
        onEditSession={handleOpenEditFlow}
        onDeleteSession={handleDeleteSession}
      />

      <EditSessionModal
        open={isEditSessionOpen}
        session={editingSessionQuery.data ?? null}
        onClose={() => requestCloseEditSessionPanel()}
        onSuccess={handleEditSessionSuccess}
        onDirtyChange={setIsEditDirty}
        calendarSlot={calendarSlot}
        onCalendarDraftChange={setEditPreview}
        onCalendarSlotSelectionEnabledChange={setIsCalendarSlotSelectionEnabled}
      />
      <SessionStatusDialog
        sessionId={statusDialog?.sessionId ?? null}
        mode={statusDialog?.mode ?? null}
        onClose={() => setStatusDialog(null)}
      />
    </main>
  );
}
