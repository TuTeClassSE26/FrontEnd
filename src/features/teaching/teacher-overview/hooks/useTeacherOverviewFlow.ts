import { useEffect, useMemo, useState } from 'react';
import { teacherOverviewDemoService } from '../services/teacherOverviewDemoService';
import type {
  TeacherOverviewFlowController,
  TeacherOverviewPanelTab,
} from '../types/teacher-overview.types';

export function useTeacherOverviewFlow(): TeacherOverviewFlowController {
  const data = teacherOverviewDemoService.getData();
  const [selectedClassId, setSelectedClassId] = useState(data.classes[0].id);
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [activePanelTab, setActivePanelTab] = useState<TeacherOverviewPanelTab>('tasks');
  const selectedClass = useMemo(
    () => data.classes.find((item) => item.id === selectedClassId) ?? data.classes[0],
    [data.classes, selectedClassId],
  );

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
    selectedClass,
    isClassDrawerOpen,
    isInviteDialogOpen,
    activePanelTab,
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    openInviteDialog: () => setIsInviteDialogOpen(true),
    closeInviteDialog: () => setIsInviteDialogOpen(false),
    selectClass: (classId) => {
      setSelectedClassId(classId);
      setIsClassDrawerOpen(false);
      setIsInviteDialogOpen(false);
    },
    setActivePanelTab,
  };
}
