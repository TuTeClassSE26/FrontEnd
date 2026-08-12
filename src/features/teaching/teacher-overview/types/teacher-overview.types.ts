export type TeacherOverviewTone = 'green' | 'amber' | 'rose' | 'blue' | 'violet';

export interface TeacherOverviewClass {
  id: string;
  name: string;
  teacherName: string;
  studentCount: number;
  tone: TeacherOverviewTone;
}

export interface TeacherOverviewKpi {
  label: string;
  value: string;
  detail: string;
  badge: string;
  tone: TeacherOverviewTone;
}

export interface TeacherOverviewScheduleItem {
  day: string;
  weekday: string;
  title: string;
  detail: string;
}

export interface TeacherOverviewClassStatus {
  totalStudents: number;
  learningStrong: number;
  needsSupport: number;
  atRisk: number;
  onTimeSubmissionRate: string;
  attendanceRate: string;
}

export interface TeacherOverviewTask {
  id: string;
  label: string;
  completed: boolean;
  dueLabel?: string;
  tone?: TeacherOverviewTone;
}

export interface TeacherOverviewData {
  classes: TeacherOverviewClass[];
  kpisByClassId: Record<string, TeacherOverviewKpi[]>;
  schedulesByClassId: Record<string, TeacherOverviewScheduleItem[]>;
  statusesByClassId: Record<string, TeacherOverviewClassStatus>;
  tasksByClassId: Record<string, TeacherOverviewTask[]>;
  notesByClassId: Record<string, string[]>;
}

export type TeacherOverviewPanelTab = 'tasks' | 'notes';

export interface TeacherOverviewFlowController {
  data: TeacherOverviewData;
  selectedClass: TeacherOverviewClass;
  isClassDrawerOpen: boolean;
  activePanelTab: TeacherOverviewPanelTab;
  openClassDrawer: () => void;
  closeClassDrawer: () => void;
  selectClass: (classId: string) => void;
  setActivePanelTab: (tab: TeacherOverviewPanelTab) => void;
}
