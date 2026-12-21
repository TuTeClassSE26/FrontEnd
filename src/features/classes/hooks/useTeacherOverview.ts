import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getMyProfile } from '@/features/profile';
import { assignmentQueryKeys, assignmentsApi } from '@/features/assignments';
import { getUpcomingScheduleRange, selectUpcomingWeekSessions, useScheduleCalendar, useTeacherSessionStats } from '@/features/schedules';
import { useTeacherClasses } from './useTeacherClasses';
import { useTeacherClassFilter } from './useTeacherClassFilter';
import { pickDefaultTeacherClass } from '../utils/class.utils';
import { useClassSettingsQuery } from './useClassSettingsQueries';
import type { TeacherOwnedClass } from '../types/class.types';
import { useTeacherClassInvitation } from './useTeacherClassInvitation';
import { useTeacherClassActivity } from './useTeacherClassActivity';
import { usePendingJoinRequestsCountQuery } from './useClassApprovalsQueries';
import type { TeacherOverviewClass, TeacherOverviewFlowController, TeacherOverviewPanelTab } from '../types/classOverview.types';
import { formatOverviewGradeLevel } from '../utils/teacherOverviewPresentation';

function toOverviewClass(item: TeacherOwnedClass, teacherName?: string): TeacherOverviewClass {
  return {
    id: item.classId,
    name: item.className,
    imageUrl: item.imageUrl,
    teacherName: teacherName?.trim() || 'Giáo viên',
    studentCount: item.studentCount,
    status: item.status,
    tone: item.tone,
    cancelReason: item.cancelReason,
  };
}

export function useTeacherOverview(): TeacherOverviewFlowController {
  const profile = useQuery({ queryKey: ['profile', 'me'], queryFn: getMyProfile });
  const teacherFullName = profile.data?.fullName;
  const [searchParams, setSearchParams] = useSearchParams();
  const teacherClasses = useTeacherClasses();
  const classFilter = useTeacherClassFilter();
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [activePanelTab, setActivePanelTab] = useState<TeacherOverviewPanelTab>('tasks');
  const classes = useMemo(() => (teacherClasses.data ?? []).map((item) => toOverviewClass(item, teacherFullName)), [teacherClasses.data, teacherFullName]);
  const requestedClassId = searchParams.get('classId');
  const selectedClass = classes.find((item) => item.id === requestedClassId) ?? null;
  const classDetailQuery = useClassSettingsQuery(selectedClass?.id);
  const scheduleRange = useMemo(() => getUpcomingScheduleRange(), []);
  const scheduleQuery = useScheduleCalendar(
    scheduleRange.start,
    scheduleRange.end,
    selectedClass?.id,
    Boolean(selectedClass),
  );
  const invitationQuery = useTeacherClassInvitation(selectedClass?.id ?? null);
  const pendingApprovalCountQuery = usePendingJoinRequestsCountQuery(selectedClass?.id ?? null);
  const activity = useTeacherClassActivity(selectedClass?.id ?? null);
  const assignmentsQuery = useQuery({
    queryKey: assignmentQueryKeys.teacherList(selectedClass?.id ?? ''),
    queryFn: () => assignmentsApi.getTeacherAssignments(selectedClass!.id),
    enabled: Boolean(selectedClass),
  });
  // Course totals in the stats do not depend on the range; the range only scopes the "range*" counts.
  const sessionStatsQuery = useTeacherSessionStats(scheduleRange.start, scheduleRange.end);
  const data = useMemo(() => {
    if (!selectedClass) return { kpisByClassId: {}, schedulesByClassId: {} };
    const invitationKpi = invitationQuery.isLoading
      ? { value: 'Đang tải…', badge: '...' }
      : invitationQuery.isError
        ? { value: 'Không thể tải', badge: 'Thử lại' }
        : invitationQuery.data
          ? { value: invitationQuery.data.inviteCode, badge: 'Chia sẻ' }
          : { value: 'Chưa có mã mời', badge: 'Cài đặt' };
    const needsGrading = (assignmentsQuery.data ?? []).reduce(
      (sum, assignment) => assignment.status === 'DRAFT' ? sum : sum + assignment.needsGradingCount,
      0,
    );
    const gradingKpi = assignmentsQuery.isLoading
      ? { value: 'Đang tải…', badge: '...' }
      : assignmentsQuery.isError || !assignmentsQuery.data
        ? { value: 'Không thể tải', badge: '—' }
        : { value: `${needsGrading} bài`, badge: needsGrading > 0 ? 'Chấm ngay' : 'Đã xong' };
    const classStats = sessionStatsQuery.data?.classes.find((item) => item.classId === selectedClass.id);
    const progressKpi = sessionStatsQuery.isLoading
      ? { value: 'Đang tải…', badge: '...' }
      : !classStats || classStats.courseTotal === 0
        ? { value: 'Chưa có buổi học', badge: '—' }
        : {
          value: `${classStats.courseTaught}/${classStats.courseTotal} buổi`,
          badge: `${Math.round((classStats.courseTaught / classStats.courseTotal) * 100)}%`,
        };
    const kpis = [
      { label: 'Mã mời vào lớp', tone: 'green' as const, ...invitationKpi },
      { label: 'Học phí đã nộp', value: 'Chưa có dữ liệu', badge: '—', tone: 'amber' as const },
      { label: 'Bài cần chấm', tone: 'rose' as const, ...gradingKpi },
      { label: 'Tiến độ dạy', tone: 'violet' as const, ...progressKpi },
    ];
    const upcomingSessions = selectUpcomingWeekSessions(scheduleQuery.data?.sessions ?? [], selectedClass.id);
    return {
      kpisByClassId: { [selectedClass.id]: kpis },
      schedulesByClassId: { [selectedClass.id]: upcomingSessions },
    };
  }, [assignmentsQuery.data, assignmentsQuery.isError, assignmentsQuery.isLoading, invitationQuery.data, invitationQuery.isError, invitationQuery.isLoading, scheduleQuery.data?.sessions, selectedClass, sessionStatsQuery.data?.classes, sessionStatsQuery.isLoading]);

  const gradeLabel = formatOverviewGradeLevel(classDetailQuery.data?.gradeLevel);
  const subjectLabel = classDetailQuery.data?.subject.subjectName?.trim();
  const classMetadataLabel = gradeLabel && subjectLabel ? `${gradeLabel} · ${subjectLabel}` : gradeLabel || subjectLabel || null;

  useEffect(() => {
    if (!teacherClasses.data || requestedClassId) return;
    const firstClassId = pickDefaultTeacherClass(teacherClasses.data)?.classId;
    if (!firstClassId) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('classId', firstClassId);
      return next;
    }, { replace: true });
  }, [requestedClassId, setSearchParams, teacherClasses.data]);

  useEffect(() => {
    if (!isClassDrawerOpen && !isInviteDialogOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsClassDrawerOpen(false);
      setIsInviteDialogOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isClassDrawerOpen, isInviteDialogOpen]);

  return {
    data,
    classes,
    selectedClass,
    teacherFullName: teacherFullName?.trim() || undefined,
    isLoadingClasses: teacherClasses.isLoading,
    classesError: teacherClasses.error instanceof Error ? teacherClasses.error : null,
    invitation: invitationQuery.data ?? null,
    isInvitationLoading: invitationQuery.isLoading,
    invitationError: invitationQuery.error instanceof Error ? invitationQuery.error : null,
    pendingApprovalCount: pendingApprovalCountQuery.data?.totalCount ?? null,
    classMetadataLabel,
    isClassMetadataLoading: classDetailQuery.isLoading,
    classMetadataError: classDetailQuery.error instanceof Error ? classDetailQuery.error : null,
    retryClassMetadata: () => { void classDetailQuery.refetch(); },
    isScheduleLoading: scheduleQuery.isLoading,
    scheduleError: scheduleQuery.error instanceof Error ? scheduleQuery.error : null,
    retrySchedule: () => { void scheduleQuery.refetch(); },
    classFilter,
    activity,
    isClassDrawerOpen,
    isInviteDialogOpen,
    activePanelTab,
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    openInviteDialog: () => setIsInviteDialogOpen(true),
    closeInviteDialog: () => setIsInviteDialogOpen(false),
    retryInvitation: () => { void invitationQuery.refetch(); },
    selectClass: (classId) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.set('classId', classId);
        return next;
      }, { replace: true });
      setIsClassDrawerOpen(false);
      setIsInviteDialogOpen(false);
    },
    setActivePanelTab,
  };
}
