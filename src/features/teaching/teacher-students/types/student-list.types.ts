import type {
  AvailabilityStubDto as GeneratedAvailabilityStubDto,
  ChangeStudentClassRequest as GeneratedChangeStudentClassRequest,
  ChangeStudentClassResultDto as GeneratedChangeStudentClassResultDto,
  ClassStudentDetailDto as GeneratedClassStudentDetailDto,
  ClassStudentDetailSummaryDto as GeneratedClassStudentDetailSummaryDto,
  ClassStudentDetailTabsDto as GeneratedClassStudentDetailTabsDto,
  ClassStudentListItemDto as GeneratedClassStudentListItemDto,
  ClassStudentListMetricsDto as GeneratedClassStudentListMetricsDto,
  ClassStudentProfileDto as GeneratedClassStudentProfileDto,
  ClassStudentsListDto as GeneratedClassStudentsListDto,
  ClassStudentsSummaryDto as GeneratedClassStudentsSummaryDto,
} from '../../../../shared/api/generated/classes.schema';
import type { TeacherOwnedClass } from '../../teacher-classes/types/teacher-classes.types';

export type ClassStudentsListResponseDto = GeneratedClassStudentsListDto;
export type ClassStudentsSummaryDto = GeneratedClassStudentsSummaryDto;
export type ClassStudentListItemDto = GeneratedClassStudentListItemDto;
export type ClassStudentListMetricsDto = GeneratedClassStudentListMetricsDto;
export type AvailabilityStubDto = GeneratedAvailabilityStubDto;
export type ClassStudentDetailDto = GeneratedClassStudentDetailDto;
export type ClassStudentDetailSummaryDto = GeneratedClassStudentDetailSummaryDto;
export type ClassStudentDetailTabsDto = GeneratedClassStudentDetailTabsDto;
export type ClassStudentProfileDto = GeneratedClassStudentProfileDto;
export type ChangeStudentClassRequestDto = GeneratedChangeStudentClassRequest;
export type ChangeStudentClassResponseDto = GeneratedChangeStudentClassResultDto;

export const enrollmentStatuses = ['Active', 'Left', 'Removed'] as const;
export type EnrollmentStatus = (typeof enrollmentStatuses)[number];
export type StudentListStatusFilter = EnrollmentStatus | 'all';

export interface TeacherStudentListQuery {
  classId: string;
  q?: string;
  status?: EnrollmentStatus;
  page: number;
  pageSize: number;
}

export interface UnavailableMetric {
  available: false;
}

export interface TeacherStudentRow {
  studentId: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  initials: string;
  enrollmentStatus: EnrollmentStatus;
  enrollmentLabel: string;
  joinedAt: string;
  metrics: {
    attendance: UnavailableMetric;
    score: UnavailableMetric;
    homework: UnavailableMetric;
    fee: UnavailableMetric;
    insight: UnavailableMetric;
  };
}

export interface TeacherStudentListData {
  classId: string;
  className: string;
  summary: {
    totalStudents: number;
    activeCount: number;
    inactiveCount: number;
    avgAttendance: UnavailableMetric;
    avgScore: UnavailableMetric;
  };
  items: TeacherStudentRow[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface TeacherStudentDetail {
  classId: string;
  className: string;
  gradeLevel: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  initials: string;
  enrollmentStatus: EnrollmentStatus;
  enrollmentLabel: string;
  joinedAt: string;
  profile: {
    dateOfBirth: string | null;
    schoolName: string | null;
    parentName: string | null;
    parentPhone: string | null;
  };
  summary: {
    score: UnavailableMetric;
    attendance: UnavailableMetric;
    rank: UnavailableMetric;
  };
  tabs: {
    overview: UnavailableMetric;
    progress: UnavailableMetric;
    homework: UnavailableMetric;
    messages: UnavailableMetric;
    tuition: UnavailableMetric;
    notes: UnavailableMetric;
  };
}

export interface RemoveStudentResponseDto {
  classId: string;
  studentId: string;
  classStudentId: string;
  enrollmentStatus: EnrollmentStatus;
  removedAt: string;
}

export interface TeacherStudentListController {
  classId: string | null;
  isClassIdValid: boolean;
  classes: TeacherOwnedClass[];
  selectedClass: TeacherOwnedClass | null;
  isLoadingClasses: boolean;
  classesError: Error | null;
  isClassDrawerOpen: boolean;
  searchInput: string;
  status: StudentListStatusFilter;
  data: TeacherStudentListData | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  selectedStudentId: string | null;
  isStudentDetailOpen: boolean;
  studentDetail: TeacherStudentDetail | undefined;
  isStudentDetailLoading: boolean;
  studentDetailError: Error | null;
  targetStudentForChangeClass: TeacherStudentRow | null;
  isChangeClassModalOpen: boolean;
  isChangingClass: boolean;
  changeClassError: Error | null;
  targetStudentForRemove: TeacherStudentRow | null;
  isRemoveModalOpen: boolean;
  isRemovingStudent: boolean;
  removeStudentError: Error | null;
  setSearchInput: (value: string) => void;
  setStatus: (value: StudentListStatusFilter) => void;
  setPage: (page: number) => void;
  retry: () => void;
  openClassDrawer: () => void;
  closeClassDrawer: () => void;
  selectClass: (classId: string) => void;
  openStudentDetail: (studentId: string) => void;
  closeStudentDetail: () => void;
  retryStudentDetail: () => void;
  openChangeClassModal: (student: TeacherStudentRow) => void;
  closeChangeClassModal: () => void;
  changeStudentClass: (targetClassId: string) => Promise<void>;
  openRemoveStudentModal: (student: TeacherStudentRow) => void;
  closeRemoveStudentModal: () => void;
  removeStudent: (student: TeacherStudentRow) => Promise<void>;
}
