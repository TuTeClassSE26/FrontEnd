import type {
  AvailabilityStubDto as GeneratedAvailabilityStubDto,
  ClassStudentListItemDto as GeneratedClassStudentListItemDto,
  ClassStudentListMetricsDto as GeneratedClassStudentListMetricsDto,
  ClassStudentsListDto as GeneratedClassStudentsListDto,
  ClassStudentsSummaryDto as GeneratedClassStudentsSummaryDto,
} from '../../../../shared/api/generated/classes.schema';
import type { TeacherOwnedClass } from '../../teacher-classes/types/teacher-classes.types';

export type ClassStudentsListResponseDto = GeneratedClassStudentsListDto;
export type ClassStudentsSummaryDto = GeneratedClassStudentsSummaryDto;
export type ClassStudentListItemDto = GeneratedClassStudentListItemDto;
export type ClassStudentListMetricsDto = GeneratedClassStudentListMetricsDto;
export type AvailabilityStubDto = GeneratedAvailabilityStubDto;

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
  setSearchInput: (value: string) => void;
  setStatus: (value: StudentListStatusFilter) => void;
  setPage: (page: number) => void;
  retry: () => void;
  openClassDrawer: () => void;
  closeClassDrawer: () => void;
  selectClass: (classId: string) => void;
}
