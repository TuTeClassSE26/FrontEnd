import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';

export interface TeacherClassMineDto {
  readonly classId?: string;
  readonly className?: string | null;
  readonly imageUrl?: string | null;
  readonly pendingApprovalCount?: number;
  readonly status?: string | null;
  readonly studentCount?: number;
  readonly subjectId?: string;
  readonly gradeLevel?: string;
  readonly cancelReason?: string | null;
}
export type TeacherClassTone = ClassSwitcherTone;
export type ClassStatusFilter = 'All' | 'Active' | 'Completed' | 'Cancelled';
export type TeacherClassStatus = Exclude<ClassStatusFilter, 'All'>;

export interface TeacherOwnedClass {
  classId: string;
  className: string;
  studentCount: number;
  imageUrl: string | null;
  status: TeacherClassStatus;
  tone: TeacherClassTone;
  pendingApprovalCount?: number;
  subjectId?: string;
  gradeLevel?: string;
  cancelReason?: string | null;
}

export interface TeacherClassFilterController {
  status: ClassStatusFilter;
  classes: TeacherOwnedClass[];
  isLoading: boolean;
  error: Error | null;
  cycleStatus: () => void;
  retry: () => void;
}
