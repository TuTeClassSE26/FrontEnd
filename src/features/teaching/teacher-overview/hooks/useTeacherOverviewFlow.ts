import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTeacherClasses } from '../../teacher-classes/hooks/useTeacherClasses';
import type { TeacherOwnedClass } from '../../teacher-classes/types/teacher-classes.types';
import { teacherOverviewDemoService } from '../services/teacherOverviewDemoService';
import type { TeacherOverviewClass, TeacherOverviewFlowController, TeacherOverviewPanelTab } from '../types/teacher-overview.types';

function toOverviewClass(item: TeacherOwnedClass, index: number): TeacherOverviewClass {
  return {
    id: item.classId,
    name: item.className,
    imageUrl: item.imageUrl,
    teacherName: 'Giáo viên',
    studentCount: item.studentCount,
    pendingApprovalCount: item.pendingApprovalCount,
    inviteCode: ['9264 1880', '7348 2516', '6182 9047', '4519 6732'][index % 4],
    inviteLink: `https://tuteclass.local/join/${item.classId}`,
    tone: item.tone,
  };
}

export function useTeacherOverviewFlow(): TeacherOverviewFlowController {
  const [searchParams, setSearchParams] = useSearchParams();
  const teacherClasses = useTeacherClasses();
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [activePanelTab, setActivePanelTab] = useState<TeacherOverviewPanelTab>('tasks');
  const classes = useMemo(() => (teacherClasses.data ?? []).map(toOverviewClass), [teacherClasses.data]);
  const requestedClassId = searchParams.get('classId');
  const selectedClass = classes.find((item) => item.id === requestedClassId) ?? null;
  const demoData = teacherOverviewDemoService.getData();
  const demoClassId = Object.keys(demoData.kpisByClassId)[0];
  const data = useMemo(() => {
    if (!selectedClass || !demoClassId) return demoData;
    const kpis = (demoData.kpisByClassId[demoClassId] ?? []).map((kpi) => (
      kpi.label === 'Mã mời vào lớp' ? { ...kpi, value: selectedClass.inviteCode } : kpi
    ));
    return {
      kpisByClassId: { [selectedClass.id]: kpis },
      schedulesByClassId: { [selectedClass.id]: demoData.schedulesByClassId[demoClassId] ?? [] },
      tasksByClassId: { [selectedClass.id]: demoData.tasksByClassId[demoClassId] ?? [] },
      notesByClassId: { [selectedClass.id]: demoData.notesByClassId[demoClassId] ?? [] },
    };
  }, [demoClassId, demoData, selectedClass]);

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
    isLoadingClasses: teacherClasses.isLoading,
    classesError: teacherClasses.error instanceof Error ? teacherClasses.error : null,
    isClassDrawerOpen,
    isInviteDialogOpen,
    activePanelTab,
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    openInviteDialog: () => setIsInviteDialogOpen(true),
    closeInviteDialog: () => setIsInviteDialogOpen(false),
    selectClass: (classId) => {
      setSearchParams({ classId }, { replace: true });
      setIsClassDrawerOpen(false);
      setIsInviteDialogOpen(false);
    },
    setActivePanelTab,
  };
}
