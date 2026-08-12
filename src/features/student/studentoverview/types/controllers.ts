import type { JoinClassResponse, StudentOverviewResponse } from './models';

export interface StudentOverviewFlowController {
  data?: StudentOverviewResponse;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  selectedClassId?: string | null;
  onSelectClass: (classId: string) => void;
  onJoinClass: (codeOrLink: string) => Promise<JoinClassResponse>;
  refetch: () => Promise<unknown>;
}
