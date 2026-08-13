import type { TeacherClassTone } from '../../teacher-classes/types/teacher-classes.types';

export type TeacherOverviewTone = 'green' | 'amber' | 'rose' | 'blue' | 'violet';

export interface TeacherOverviewClass {
  id: string;
  name: string;
  imageUrl: string | null;
  teacherName: string;
  studentCount: number;
  pendingApprovalCount: number;
  inviteCode: string;
  inviteLink: string;
  tone: TeacherClassTone;
}

export interface TeacherOverviewKpi {
  label: string;
  value: string;
  badge: string;
  tone: TeacherOverviewTone;
}

export interface TeacherOverviewScheduleItem {
  day: string;
  weekday: string;
  title: string;
  detail: string;
}

export interface TeacherOverviewTask {
  id: string;
  label: string;
  completed: boolean;
  dueLabel?: string;
  tone?: TeacherOverviewTone;
}

export interface TeacherOverviewData {
  kpisByClassId: Record<string, TeacherOverviewKpi[]>;
  schedulesByClassId: Record<string, TeacherOverviewScheduleItem[]>;
  tasksByClassId: Record<string, TeacherOverviewTask[]>;
  notesByClassId: Record<string, string[]>;
}

export type TeacherOverviewPanelTab = 'tasks' | 'notes';

export interface TeacherOverviewFlowController {
  data: TeacherOverviewData;
  classes: TeacherOverviewClass[];
  selectedClass: TeacherOverviewClass | null;
  isLoadingClasses: boolean;
  classesError: Error | null;
  isClassDrawerOpen: boolean;
  isInviteDialogOpen: boolean;
  activePanelTab: TeacherOverviewPanelTab;
  openClassDrawer: () => void;
  closeClassDrawer: () => void;
  openInviteDialog: () => void;
  closeInviteDialog: () => void;
  selectClass: (classId: string) => void;
  setActivePanelTab: (tab: TeacherOverviewPanelTab) => void;
}
