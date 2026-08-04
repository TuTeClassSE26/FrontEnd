import { beforeEach, describe, expect, it } from 'vitest';
import {
  getNotificationPreferences,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from './notificationsApi';

describe('mock notification adapter', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('filters notifications and updates unread state', async () => {
    const unread = await getNotifications('student', { readState: 'unread' });
    expect(unread.length).toBeGreaterThan(0);
    await markNotificationRead('student', unread[0].id);
    expect(await getUnreadNotificationCount('student')).toBe(unread.length - 1);

    await markAllNotificationsRead('student');
    expect(await getUnreadNotificationCount('student')).toBe(0);
  });

  it('persists notification preferences for the active mock session', async () => {
    const preferences = await updateNotificationPreferences('teacher', {
      inAppEnabled: true,
      emailEnabled: false,
      frequency: 'daily',
    });
    expect(preferences).toMatchObject({ emailEnabled: false, frequency: 'daily' });
    await expect(getNotificationPreferences('teacher')).resolves.toEqual(preferences);
  });
});
