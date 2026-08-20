import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { getMyProfile } from '@/features/profile';
import { ROLES } from '@/shared/constants/roles';
import { CreateSchedulePanel } from '../components/create/CreateSchedulePanel';
import { EditScopeModal } from '../components/edit/EditScopeModal';
import { EditSessionModal } from '../components/edit/EditSessionModal';
import { ScheduleDetailModal } from '../components/session-detail/ScheduleDetailModal';
import { ScheduleGrid } from '../components/calendar/ScheduleGrid';
import { ScheduleLegend } from '../components/calendar/ScheduleLegend';
import { TeacherScheduleHeader } from '../components/calendar/TeacherScheduleHeader';
import { useMyScheduleClasses, useScheduleCalendar, useScheduleSessionDetail } from '../hooks/useTeacherSchedules';
import type { ScheduleViewMode } from '../types/schedule.types';
import '../components/calendar/teacherSchedule.css';

export default function TeacherSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassId = searchParams.get('classId') || undefined;

  const [currentDate, setCurrentDate] = useState(() => dayjs());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingPatternId, setEditingPatternId] = useState<string | null>(null);
  const [isEditScopeOpen, setIsEditScopeOpen] = useState(false);
  const [isEditSessionOpen, setIsEditSessionOpen] = useState(false);
  const [editSessionTitle, setEditSessionTitle] = useState('Sửa một buổi');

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
      { replace: true }
    );
    setIsOpenDrawer(false);
  };

  function exitEditMode() {
    setIsEditMode(false);
    setEditingSessionId(null);
    setEditingPatternId(null);
    setIsEditScopeOpen(false);
    setIsEditSessionOpen(false);
  }

  function closeEditSessionPanel() {
    setIsEditSessionOpen(false);
    setEditingSessionId(null);
    setEditingPatternId(null);
  }

  function closeSidePanel() {
    setIsCreatePanelOpen(false);
    closeEditSessionPanel();
  }

  function handleEditSessionSuccess(savedDate: Dayjs) {
    const monday = currentDate.startOf('week').add(1, 'day');
    const weekStart = monday.startOf('day');
    const weekEnd = monday.add(6, 'day').endOf('day');
    if (savedDate.isBefore(weekStart, 'day') || savedDate.isAfter(weekEnd, 'day')) {
      setCurrentDate(savedDate);
    }
    closeEditSessionPanel();
  }

  const handleToggleEditMode = () => {
    setIsEditMode((current) => {
      const next = !current;
      if (next) {
        setIsCreatePanelOpen(false);
        setIsEditSessionOpen(false);
      } else {
        setEditingSessionId(null);
        setEditingPatternId(null);
        setIsEditScopeOpen(false);
        setIsEditSessionOpen(false);
      }
      return next;
    });
  };

  const handleOpenCreatePanel = () => {
    exitEditMode();
    setIsCreatePanelOpen(true);
  };

  const handleOpenEditFlow = (sessionId: string, patternId: string | null) => {
    setEditingSessionId(sessionId);
    setEditingPatternId(patternId);
    setIsEditScopeOpen(true);
  };

  const isSidePanelOpen = isCreatePanelOpen || isEditSessionOpen;

  return (
    <main
      className={`teacher-schedule${isSidePanelOpen ? ' is-split-view' : ''}${isEditMode ? ' is-edit-mode' : ''}`}
      aria-label="Giao diện Lịch dạy và học"
    >
      {isEditMode && !isSidePanelOpen && (
        <div className="teacher-schedule-edit-focus" aria-hidden="true" />
      )}
      {isSidePanelOpen && (
        <div
          className="teacher-schedule-overlay"
          onClick={closeSidePanel}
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
          onOpenCreateModal={handleOpenCreatePanel}
          isEditMode={isEditMode}
          isSidePanelOpen={isSidePanelOpen}
          onToggleEditMode={handleToggleEditMode}
        />

        <ScheduleGrid
          currentWeekDays={weekDays}
          sessions={sessions}
          selectedClassId={selectedClassId}
          onSelectSession={(sessionId) => {
            if (!isEditMode) {
              setSelectedSessionId(sessionId);
            }
          }}
          isLoading={calendarQuery.isLoading}
          isTeacher={isTeacher}
          isCreateMode={isCreatePanelOpen}
          isEditMode={isEditMode}
          onEditSession={handleOpenEditFlow}
        />

        <ScheduleLegend
          classes={classes}
          selectedClassId={selectedClassId}
          onSelectClass={handleSelectClass}
        />
      </div>

      {/* Right Side Create Schedule Panel (Images 3 & 4) */}
      {isTeacher && isCreatePanelOpen && (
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

      <EditScopeModal
        open={isEditScopeOpen}
        patternId={editingPatternId}
        onClose={() => setIsEditScopeOpen(false)}
        onSelectSingle={() => {
          setIsEditScopeOpen(false);
          setIsCreatePanelOpen(false);
          setEditSessionTitle('Sửa một buổi');
          setIsEditSessionOpen(true);
        }}
        onSelectRecurring={() => {
          setIsEditScopeOpen(false);
          setIsCreatePanelOpen(false);
          setEditSessionTitle('Sửa lịch lặp');
          setIsEditSessionOpen(true);
        }}
      />

      <EditSessionModal
        open={isEditSessionOpen}
        session={editingSessionQuery.data ?? null}
        existingSessions={sessions}
        title={editSessionTitle}
        onClose={closeEditSessionPanel}
        onSuccess={handleEditSessionSuccess}
      />
    </main>
  );
}
