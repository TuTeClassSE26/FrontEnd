import { describe, expect, it } from 'vitest';
import { getNotificationTarget } from '../../../src/features/notifications/utils/notificationTarget';
import type { AppNotification } from '../../../src/features/notifications/types/notification.types';

const baseNotification: AppNotification = {
  id: 'test',
  category: 'assignment',
  title: 'Test',
  content: 'Test content',
  createdAt: new Date().toISOString(),
  isRead: false,
  targetType: 'assignment',
  targetId: 'assignment-1',
  priority: 'normal',
};

describe('notification target mapping', () => {
  it('uses role-specific assignment destinations', () => {
    expect(getNotificationTarget(baseNotification, 'student')).toBe('/student/assignments');
    expect(getNotificationTarget(baseNotification, 'teacher')).toBe('/teacher/homework');
  });

  it('rejects an unavailable student tuition target', () => {
    expect(getNotificationTarget({ ...baseNotification, targetType: 'tuition' }, 'student')).toBeNull();
  });
});
