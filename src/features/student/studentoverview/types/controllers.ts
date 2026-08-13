import type { JoinClassPreviewDto, JoinClassResponse, StudentOverviewResponse } from './models';

export interface StudentOverviewFlowController {
  data?: StudentOverviewResponse;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  selectedClassId?: string | null;
  isClassSelectionValid: boolean;
  onSelectClass: (classId: string) => void;
  onPreviewJoinClass: (codeOrLink: string) => Promise<JoinClassPreviewDto>;
  onJoinClass: (codeOrLink: string) => Promise<JoinClassResponse>;
  refetch: () => Promise<unknown>;
}
