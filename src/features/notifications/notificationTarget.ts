import type { UserRole } from '../auth/types';
import type { AppNotification } from './types';

export function getNotificationTarget(notification: AppNotification, role: UserRole): string | null {
  if (role === 'admin') return null;

  const rolePrefix = role === 'teacher' ? '/teacher' : '/student';
  const targetByType: Record<AppNotification['targetType'], string | null> = {
    overview: `${rolePrefix}/notifications`,
    schedule: `${rolePrefix}/notifications`,
    attendance: `${rolePrefix}/notifications`,
    assignment: `${rolePrefix}/notifications`,
    material: `${rolePrefix}/notifications`,
    tuition: role === 'teacher' ? '/teacher/tuition' : `${rolePrefix}/notifications`,
    discussion: `${rolePrefix}/notifications`,
  };

  return targetByType[notification.targetType];
}

export function notificationCategoryLabel(category: AppNotification['category']) {
  const labels: Record<AppNotification['category'], string> = {
    schedule: 'Lịch học',
    assignment: 'Bài tập',
    attendance: 'Điểm danh',
    material: 'Tài liệu',
    tuition: 'Học phí',
    discussion: 'Trao đổi',
    system: 'Hệ thống',
    ai: 'AI',
  };
  return labels[category];
}
