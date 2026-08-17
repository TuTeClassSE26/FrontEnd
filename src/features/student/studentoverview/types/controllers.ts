import type { ClassGradesResponse, ClassMembersResponse, JoinClassPreviewDto, JoinClassResponse, StudentOverviewResponse } from './models';
import type { StudentTodoController } from './student-todos.types';

export interface StudentOverviewFlowController {
  data?: StudentOverviewResponse;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  todo: StudentTodoController;
  selectedClassId?: string | null;
  isClassSelectionValid: boolean;
  statusFilter?: string;
  onStatusFilterChange?: (status: string) => void;
  onSelectClass: (classId: string) => void;
  onFetchClassMembers?: (classId: string) => Promise<ClassMembersResponse>;
  onFetchClassGrades?: (classId: string) => Promise<ClassGradesResponse | null>;
  onPreviewJoinClass: (codeOrLink: string) => Promise<JoinClassPreviewDto>;
  onJoinClass: (codeOrLink: string) => Promise<JoinClassResponse>;
  refetch: () => Promise<unknown>;
}
