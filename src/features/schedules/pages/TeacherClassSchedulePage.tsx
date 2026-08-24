import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
import { calculateAdjustedSlotTime } from '../utils/sessionOverlap.utils';
import { getScheduleLocalDateIso } from '../utils/scheduleDateTime.utils';
import { formatPatternUpdateSuccess } from '../utils/patternUpdateResult.utils';
import { getScheduleApiErrorMessage } from '../utils/scheduleError.utils';
import '../components/calendar/teacherSchedule.css';

export default function TeacherClassSchedulePage() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();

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

  const handleSelectClass = (selectedId: string) => {
    if (selectedId) {
      navigate(`/classes/${encodeURIComponent(selectedId)}/schedules`);
    } else {
      navigate('/teacher/schedules');
    }
    setIsOpenDrawer(false);
  };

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

  async function handleDeleteSession(sessionId: string) {
    try {
      await deleteSessionMutation.mutateAsync(sessionId);
      message.success('Đã xóa buổi học!');
      if (selectedSessionId === sessionId) setSelectedSessionId(null);
      if (editingSessionId === sessionId) closeEditSessionPanel();
    } catch (err) {
      message.error(
        getScheduleApiErrorMessage(
          err,
          'Không thể xóa buổi học. Vui lòng thử lại.',
        ),
      );
    }
  }

  function handleEditSessionSuccess(
    savedDate: Dayjs,
    patternResult?: UpdatePatternResultDto,
  ) {
    if (savedDate.isValid()) {
      const monday = currentDate.startOf('week').add(1, 'day');
      const weekStart = monday.startOf('day');
      const weekEnd = monday.add(6, 'day').endOf('day');
      if (
        savedDate.isBefore(weekStart, 'day') ||
        savedDate.isAfter(weekEnd, 'day')
      ) {
        setCurrentDate(savedDate);
      }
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

    const allSessions = [
      ...sessions.filter(
        (s) => getScheduleLocalDateIso(s.startDateTime) === dateIso,
      ),
      ...draftSessions.filter(
        (s) => getScheduleLocalDateIso(s.startDateTime) === dateIso,
      ),
    ];

    const result = calculateAdjustedSlotTime(allSessions, dateIso, hour);

    if (result.hasOverlap) {
      const clickedHourStr = `${String(hour).padStart(2, '0')}:00`;
      message.info(
        `Khung giờ ${clickedHourStr} bị trùng với buổi học đã có (${result.overlappingSessionStr}). Hệ thống đã tự động điều chỉnh giờ bắt đầu sang ${result.adjustedStartStr}.`,
      );
    }

    const finalEndMins = result.adjustedStartMins + sessionDurationMins;
    const finalEndHour = Math.floor(finalEndMins / 60) % 24;
    const finalEndMin = finalEndMins % 60;

    setCreatePanelInitialDate(dateIso);
    setCreatePanelInitialHour(result.adjustedStartHour);

    setAddedGridCellEvent({
      dateIso,
      startHour: result.adjustedStartHour,
      startMinute: result.adjustedStartMin,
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
      aria-label="Giao diện Lịch dạy theo lớp"
    >
      <div className="teacher-schedule-card-wrapper">
        <TeacherScheduleHeader
          heading="Lịch dạy"
          selectedClassId={classId}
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
          selectedClassId={classId}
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
          onMoveSlotClick={(dateIso, startHour) =>
            setCalendarSlot({ dateIso, startHour })
          }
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
