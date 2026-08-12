import type { UserRole } from '../../auth/types';
import type { AppNotification } from '../types/notification.types';

export function getNotificationTarget(notification: AppNotification, role: UserRole): string | null {
  if (role === 'admin') return null;

  const rolePrefix = role === 'teacher' ? '/teacher' : '/student';
  const targetByType: Record<AppNotification['targetType'], string | null> = {
    overview: `${rolePrefix}/overview`,
    schedule: role === 'teacher' ? '/teacher/calendar' : '/student/schedule',
    attendance: role === 'teacher' ? '/teacher/calendar' : '/student/schedule',
    assignment: role === 'teacher' ? '/teacher/homework' : '/student/assignments',
    material: role === 'teacher' ? '/teacher/materials' : '/student/resources',
    tuition: role === 'teacher' ? '/teacher/tuition' : null,
    discussion: role === 'teacher' ? '/teacher/messages' : '/student/discussion',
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
