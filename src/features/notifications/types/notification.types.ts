import type { FormInstance } from 'antd';
import type { ReactNode } from 'react';
import type { UserRole } from '../../auth/types';

export const notificationCategories = ['schedule', 'assignment', 'attendance', 'material', 'tuition', 'discussion', 'system', 'ai'] as const;
export type NotificationCategory = (typeof notificationCategories)[number];
export type NotificationPriority = 'low' | 'normal' | 'high';
export type NotificationTargetType = 'schedule' | 'assignment' | 'attendance' | 'material' | 'tuition' | 'discussion' | 'overview';
export type NotificationRecipientRole = Exclude<UserRole, 'admin'>;

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  targetType: NotificationTargetType;
  targetId: string;
  classId?: string;
  priority: NotificationPriority;
}

export interface NotificationFilters {
  category?: NotificationCategory;
  readState?: 'all' | 'read' | 'unread';
}

export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  frequency: 'instant' | 'daily' | 'weekly';
}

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
