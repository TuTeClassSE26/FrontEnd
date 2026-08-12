import type { ReactNode } from 'react';
import type { SessionUser } from '../models/identity.models';

export interface ForbiddenController {
  target: string;
  goToTarget: () => void;
}

export interface SessionControlsController {
  user: SessionUser | null;
  isPending: boolean;
  roleLabel: string;
  profilePath: string;
  notificationsPath: string;
  isProfileActive: boolean;
  initials: string;
  messageContextHolder: ReactNode;
  navigateTo: (target: string) => void;
  signOut: () => Promise<void>;
}
