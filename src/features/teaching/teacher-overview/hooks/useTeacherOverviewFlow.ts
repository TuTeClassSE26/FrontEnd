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
  const [activePanelTab, setActivePanelTab] = useState<TeacherOverviewPanelTab>('tasks');
  const selectedClass = useMemo(
    () => data.classes.find((item) => item.id === selectedClassId) ?? data.classes[0],
    [data.classes, selectedClassId],
  );

  useEffect(() => {
    if (!isClassDrawerOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsClassDrawerOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isClassDrawerOpen]);

  return {
    data,
    selectedClass,
    isClassDrawerOpen,
    activePanelTab,
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    selectClass: (classId) => {
      setSelectedClassId(classId);
      setIsClassDrawerOpen(false);
    },
    setActivePanelTab,
  };
}
