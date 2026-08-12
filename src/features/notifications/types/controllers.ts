import type { FormInstance } from 'antd';
import type { ReactNode } from 'react';
import type { AppNotification, NotificationRecipientRole } from './models';
import type { NotificationFilters } from './filters';
import type { NotificationPreferences } from './preferences';

export interface NotificationCenterController {
  role: NotificationRecipientRole;
  filters: NotificationFilters;
  preferencesOpen: boolean;
  form: FormInstance<NotificationPreferences>;
  messageContextHolder: ReactNode;
  notifications: {
    data?: AppNotification[];
    isLoading: boolean;
    isError: boolean;
    refetch: () => Promise<unknown>;
  };
  preferences?: NotificationPreferences;
  markAllPending: boolean;
  updatePreferencesPending: boolean;
  setCategory: (category: NotificationFilters['category']) => void;
  setReadState: (readState: NonNullable<NotificationFilters['readState']>) => void;
  openNotification: (notification: AppNotification) => Promise<void>;
  openPreferences: () => void;
  closePreferences: () => void;
  savePreferences: (values: NotificationPreferences) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export interface NotificationBellController {
  role: NotificationRecipientRole | null;
  notifications: AppNotification[];
  isLoading: boolean;
  unreadCount: number;
  messageContextHolder: ReactNode;
  openNotification: (notification: AppNotification) => Promise<void>;
  showAll: () => void;
}
