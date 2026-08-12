import type { ReactNode } from 'react';

export type {
  RevokeOtherSessionsRequest as RevokeOtherSessionsRequestDto,
  UserSessionDto,
} from '../../../shared/api/generated/users.schema';

export interface UserSession {
  sessionId: string;
  createdAt: string;
  expiresAt: string;
  createdByIp: string | null;
  isCurrent: boolean;
}

export interface RevokeOtherSessionsRequest {
  currentRefreshToken: string;
}

export interface ActiveSessionsController {
  sessions: UserSession[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  otherSessionsCount: number;
  isBusy: boolean;
  revokeOthersPending: boolean;
  messageContextHolder: ReactNode;
  refetch: () => Promise<unknown>;
  handleRevokeOne: (session: UserSession) => Promise<void>;
  handleRevokeOthers: () => Promise<void>;
}
