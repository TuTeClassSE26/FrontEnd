import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs, { type Dayjs } from 'dayjs';
import { message } from 'antd';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import {
  CreateSchedulePanel,
  type AddedGridCellEvent,
} from '../create/CreateSchedulePanel';
import { EditSessionModal } from '../edit/EditSessionModal';
import type { CalendarEditPreview } from '../../types/scheduleEdit.types';
import { ScheduleDetailModal } from '../session-detail/ScheduleDetailModal';
import { SessionStatusDialog } from '../session-detail/SessionStatusDialog';
import { ScheduleGrid } from './ScheduleGrid';
import { TeacherScheduleHeader } from './TeacherScheduleHeader';
import {
  useDeleteSessionMutation,
  useMyScheduleClasses,
  useScheduleCalendar,
  useScheduleSessionDetail,
} from '../../hooks/useSchedules';
import type {
  DeleteSessionScope,
  ScheduleSessionDto,
  ScheduleViewMode,
  ConvertToRecurringResultDto,
  UpdatePatternResultDto,
} from '../../types/schedule.types';
import type { SessionStatusDialogMode } from '../../types/sessionDetail.types';
import { getScheduleLocalDateIso } from '../../utils/scheduleDateTime.utils';
import { calculateAdjustedSlotTime } from '../../utils/sessionOverlap.utils';
import { formatScheduleSeriesSuccess } from '../../utils/patternUpdateResult.utils';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';
import './teacherSchedule.css';

export interface TeacherScheduleScreenProps {
  selectedClassId?: string;
  onSelectClass: (classId: string) => void;
  ariaLabel?: string;
}

export function TeacherScheduleScreen({
  selectedClassId,
  onSelectClass,
  ariaLabel = 'Giao diện Lịch dạy và học',
}: TeacherScheduleScreenProps) {

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  // `?sessionId=` (e.g. from a notification) opens that session's detail on its week, then leaves the URL.
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSessionId = searchParams.get('sessionId') || null;
  const requestedSessionQuery = useScheduleSessionDetail(requestedSessionId);

  useEffect(() => {
    if (!requestedSessionId || requestedSessionQuery.isLoading) return;
    if (requestedSessionQuery.data) {
      setCurrentDate(dayjs(requestedSessionQuery.data.startDateTime));
      setSelectedSessionId(requestedSessionQuery.data.sessionId);
    }
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('sessionId');
        return next;
      },
      { replace: true },
    );
  }, [requestedSessionId, requestedSessionQuery.data, requestedSessionQuery.isLoading, setSearchParams]);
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

  const isTeacher = true;

  const deleteSessionMutation = useDeleteSessionMutation();

  const handleDeleteSession = async (
    sessionId: string,
    scope: DeleteSessionScope = 'Single',
  ) => {
    try {
      const result = await deleteSessionMutation.mutateAsync({ sessionId, scope });
      const deletedIds = result.deletedSessionIds?.length
        ? result.deletedSessionIds
        : [sessionId];
      if (selectedSessionId && deletedIds.includes(selectedSessionId)) setSelectedSessionId(null);
      if (editingSessionId && deletedIds.includes(editingSessionId)) closeEditSessionPanel();
      message.success(
        scope === 'Single' ? 'Đã xóa buổi học thành công!' : result.message,
      );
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
  // Teacher grid needs the complete week so sessions outside the selected class
  // remain visible in their muted state. `selectedClassId` is a presentation
  // filter applied by ScheduleGrid, not a server-side result filter here.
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
    onSelectClass(classId);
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
    patternResult?: UpdatePatternResultDto | ConvertToRecurringResultDto,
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
      message.success(formatScheduleSeriesSuccess(patternResult));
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
    const adjustedSlot = calculateAdjustedSlotTime(allSessions, dateIso, hour);

    const overlappingSession = adjustedSlot.hasOverlap;

    if (overlappingSession) {
      finalStartMins = adjustedSlot.adjustedStartMins;

      const [sessionStartStr = '', sessionEndStr = ''] = (
        adjustedSlot.overlappingSessionStr ?? ''
      ).split(' - ');
      const adjStartStr = adjustedSlot.adjustedStartStr;
      const clickedHourStr = `${String(hour).padStart(2, '0')}:00`;

      message.info(
        `Khung giờ ${clickedHourStr} bị trùng với buổi học đã có (${sessionStartStr} - ${sessionEndStr}). Hệ thống đã tự động điều chỉnh giờ bắt đầu sang ${adjStartStr}.`,
      );
    }

    finalStartMins = adjustedSlot.adjustedStartMins;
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
      aria-label={ariaLabel}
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
          moveSourceSessionIds={editPreview?.sourceSessionIds ?? null}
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
