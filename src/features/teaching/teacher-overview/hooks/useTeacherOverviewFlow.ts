import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOptionalAuth } from '../../../../contexts/AuthContext';
import { useProfile } from '../../../profile/hooks/useProfileDetails';
import { useTeacherClasses } from '../../teacher-classes/hooks/useTeacherClasses';
import type { ClassStatusFilter, TeacherClassFilterController, TeacherOwnedClass } from '../../teacher-classes/types/teacher-classes.types';
import { useTeacherClassInvitation } from './useTeacherClassInvitation';
import { useTeacherClassActivity } from './useTeacherClassActivity';
import { usePendingJoinRequestsCountQuery } from '../../class-approvals/hooks/useJoinRequests';
import { teacherOverviewDemoService } from '../services/teacherOverviewDemoService';
import type { TeacherOverviewClass, TeacherOverviewFlowController, TeacherOverviewPanelTab } from '../types/teacher-overview.types';

function toOverviewClass(item: TeacherOwnedClass, teacherName?: string): TeacherOverviewClass {
  return {
    id: item.classId,
    name: item.className,
    imageUrl: item.imageUrl,
    teacherName: teacherName?.trim() || 'Giáo viên',
    studentCount: item.studentCount,
    status: item.status,
    tone: item.tone,
  };
}

export function useTeacherOverviewFlow(): TeacherOverviewFlowController {
  const auth = useOptionalAuth();
  const { data: profile } = useProfile();
  const teacherFullName = profile?.fullName || auth?.user?.fullName;
  const [searchParams, setSearchParams] = useSearchParams();
  const teacherClasses = useTeacherClasses();
  const [classStatusFilter, setClassStatusFilter] = useState<ClassStatusFilter>('All');
  const filteredTeacherClasses = useTeacherClasses(classStatusFilter);
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [activePanelTab, setActivePanelTab] = useState<TeacherOverviewPanelTab>('tasks');
  const classes = useMemo(() => (teacherClasses.data ?? []).map((item) => toOverviewClass(item, teacherFullName)), [teacherClasses.data, teacherFullName]);
  const classFilter: TeacherClassFilterController = {
    status: classStatusFilter,
    classes: filteredTeacherClasses.data ?? [],
    isLoading: filteredTeacherClasses.isLoading || filteredTeacherClasses.isFetching,
    error: filteredTeacherClasses.error instanceof Error ? filteredTeacherClasses.error : null,
    cycleStatus: () => setClassStatusFilter((current) => current === 'All' ? 'Active' : current === 'Active' ? 'Completed' : 'All'),
    retry: () => { void filteredTeacherClasses.refetch(); },
  };
  const requestedClassId = searchParams.get('classId');
  const selectedClass = classes.find((item) => item.id === requestedClassId) ?? null;
  const invitationQuery = useTeacherClassInvitation(selectedClass?.id ?? null);
  const pendingApprovalCountQuery = usePendingJoinRequestsCountQuery(selectedClass?.id ?? null);
  const activity = useTeacherClassActivity(selectedClass?.id ?? null);
  const demoData = teacherOverviewDemoService.getData();
  const demoClassId = Object.keys(demoData.kpisByClassId)[0];
  const data = useMemo(() => {
    if (!selectedClass || !demoClassId) return demoData;
    const invitationKpi = invitationQuery.isLoading
      ? { value: 'Đang tải…', badge: '...' }
      : invitationQuery.isError
        ? { value: 'Không thể tải', badge: 'Thử lại' }
        : invitationQuery.data
          ? { value: invitationQuery.data.inviteCode, badge: 'Chia sẻ' }
          : { value: 'Chưa có mã mời', badge: 'Cài đặt' };
    const kpis = (demoData.kpisByClassId[demoClassId] ?? []).map((kpi) => (
      kpi.label === 'Mã mời vào lớp' ? { ...kpi, ...invitationKpi } : kpi
    ));
    return {
      kpisByClassId: { [selectedClass.id]: kpis },
      schedulesByClassId: { [selectedClass.id]: demoData.schedulesByClassId[demoClassId] ?? [] },
    };
  }, [demoClassId, demoData, invitationQuery.data, invitationQuery.isError, invitationQuery.isLoading, selectedClass]);

  useEffect(() => {
    if (!teacherClasses.data?.length || requestedClassId) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('classId', teacherClasses.data![0].classId);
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
      setSearchParams({ classId }, { replace: true });
      setIsClassDrawerOpen(false);
      setIsInviteDialogOpen(false);
    },
    setActivePanelTab,
  };
}
