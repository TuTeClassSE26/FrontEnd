import type { NotificationCategory } from './models';

export interface NotificationFilters {
  category?: NotificationCategory;
  readState?: 'all' | 'read' | 'unread';
}
