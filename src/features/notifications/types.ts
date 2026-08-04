import type { UserRole } from '../auth/types';

export const notificationCategories = [
  'schedule', 'assignment', 'attendance', 'material', 'tuition', 'discussion', 'system', 'ai',
] as const;
export type NotificationCategory = (typeof notificationCategories)[number];
export type NotificationPriority = 'low' | 'normal' | 'high';
export type NotificationTargetType =
  | 'schedule' | 'assignment' | 'attendance' | 'material' | 'tuition' | 'discussion' | 'overview';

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

export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  frequency: 'instant' | 'daily' | 'weekly';
}

export interface NotificationFilters {
  category?: NotificationCategory;
  readState?: 'all' | 'read' | 'unread';
}

export type NotificationRecipientRole = Exclude<UserRole, 'admin'>;
