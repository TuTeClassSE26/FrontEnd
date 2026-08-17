import type { TeacherClassFilterController, TeacherClassStatus, TeacherClassTone } from '../../teacher-classes/types/teacher-classes.types';
import type { TeacherClassActivityController } from './class-notes-todos.types';
import type {
  ClassInvitationDto as GeneratedClassInvitationDto,
  ClassInvitationsListDto as GeneratedClassInvitationsListDto,
} from '../../../../shared/api/generated/classes.schema';

export type ClassInvitationDto = GeneratedClassInvitationDto;
export type ClassInvitationsListDto = GeneratedClassInvitationsListDto;

export type TeacherOverviewTone = 'green' | 'amber' | 'rose' | 'blue' | 'violet';

export interface TeacherOverviewClass {
  id: string;
  name: string;
  imageUrl: string | null;
  teacherName: string;
  studentCount: number;
  status: TeacherClassStatus;
  tone: TeacherClassTone;
}

export interface TeacherClassInvitation {
  invitationId: string;
  classId: string;
  inviteCode: string;
  inviteLink: string;
  expiresAt: string | null;
  createdAt: string;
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

export interface TeacherOverviewData {
  kpisByClassId: Record<string, TeacherOverviewKpi[]>;
  schedulesByClassId: Record<string, TeacherOverviewScheduleItem[]>;
}

export type TeacherOverviewPanelTab = 'tasks' | 'notes';

export interface TeacherOverviewFlowController {
  data: TeacherOverviewData;
  classes: TeacherOverviewClass[];
  selectedClass: TeacherOverviewClass | null;
  teacherFullName?: string;
  isLoadingClasses: boolean;
  classesError: Error | null;
  invitation: TeacherClassInvitation | null;
  isInvitationLoading: boolean;
  invitationError: Error | null;
  pendingApprovalCount: number | null;
  classFilter: TeacherClassFilterController;
  activity: TeacherClassActivityController;
  isClassDrawerOpen: boolean;
  isInviteDialogOpen: boolean;
  activePanelTab: TeacherOverviewPanelTab;
  openClassDrawer: () => void;
  closeClassDrawer: () => void;
  openInviteDialog: () => void;
  closeInviteDialog: () => void;
  retryInvitation: () => void;
  selectClass: (classId: string) => void;
  setActivePanelTab: (tab: TeacherOverviewPanelTab) => void;
}
