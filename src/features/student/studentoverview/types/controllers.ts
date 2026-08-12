import type { StudentOverviewResponseDto } from './dto';

export interface StudentOverviewFlowController {
  data?: StudentOverviewResponseDto;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  selectedClassId?: string | null;
  onSelectClass: (classId: string) => void;
  refetch: () => Promise<unknown>;
}
