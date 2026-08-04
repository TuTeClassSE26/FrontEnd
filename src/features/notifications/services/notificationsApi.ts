import { apiClient } from '../../../shared/services/apiClient';
import type {
  AppNotification,
  NotificationFilters,
  NotificationPreferences,
  NotificationRecipientRole,
} from '../types';

const notificationMode = import.meta.env.VITE_NOTIFICATION_MODE ?? 'mock';
const storagePrefix = 'tuteclass.mock.notifications.';
const preferencePrefix = 'tuteclass.mock.notification-preferences.';

const now = new Date();
const initialNotifications: Record<NotificationRecipientRole, AppNotification[]> = {
  student: [
    { id: 'student-1', category: 'assignment', title: 'Bài tập mới', content: 'Bài tập chương 3 cần hoàn thành trước thứ Sáu.', createdAt: new Date(now.getTime() - 15 * 60_000).toISOString(), isRead: false, targetType: 'assignment', targetId: 'chapter-3', classId: 'math-9a', priority: 'high' },
    { id: 'student-2', category: 'schedule', title: 'Buổi học sắp tới', content: 'Toán 9A bắt đầu lúc 19:00 ngày mai.', createdAt: new Date(now.getTime() - 2 * 3_600_000).toISOString(), isRead: false, targetType: 'schedule', targetId: 'lesson-1', classId: 'math-9a', priority: 'normal' },
    { id: 'student-3', category: 'material', title: 'Tài liệu mới', content: 'Cô Lan đã thêm tài liệu ôn tập chương 2.', createdAt: new Date(now.getTime() - 26 * 3_600_000).toISOString(), isRead: true, targetType: 'material', targetId: 'material-1', classId: 'math-9a', priority: 'normal' },
  ],
  teacher: [
    { id: 'teacher-1', category: 'attendance', title: 'Cần điểm danh', content: 'Buổi Toán 10A đang chờ hoàn tất điểm danh.', createdAt: new Date(now.getTime() - 8 * 60_000).toISOString(), isRead: false, targetType: 'attendance', targetId: 'lesson-2', classId: 'math-10a', priority: 'high' },
    { id: 'teacher-2', category: 'tuition', title: 'Học phí đến hạn', content: 'Có 3 học viên chưa hoàn tất học phí tháng này.', createdAt: new Date(now.getTime() - 90 * 60_000).toISOString(), isRead: false, targetType: 'tuition', targetId: 'fee-1', classId: 'math-10a', priority: 'high' },
    { id: 'teacher-3', category: 'discussion', title: 'Câu hỏi mới từ học viên', content: 'Minh Anh đã gửi câu hỏi trong lớp Toán 9A.', createdAt: new Date(now.getTime() - 5 * 3_600_000).toISOString(), isRead: true, targetType: 'discussion', targetId: 'thread-1', classId: 'math-9a', priority: 'normal' },
  ],
};

const defaultPreferences: NotificationPreferences = {
  inAppEnabled: true,
  emailEnabled: true,
  frequency: 'instant',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.sessionStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is optional for local preview.
  }
}

function mockNotifications(role: NotificationRecipientRole) {
  return readStorage(`${storagePrefix}${role}`, initialNotifications[role]);
}

function saveMockNotifications(role: NotificationRecipientRole, notifications: AppNotification[]) {
  writeStorage(`${storagePrefix}${role}`, notifications);
}

export async function getNotifications(role: NotificationRecipientRole, filters: NotificationFilters = {}) {
  if (notificationMode !== 'mock') {
    const response = await apiClient.get<AppNotification[]>('/api/notifications', { params: filters });
    return response.data;
  }

  return mockNotifications(role).filter((notification) => {
    const categoryMatches = !filters.category || notification.category === filters.category;
    const readMatches = !filters.readState || filters.readState === 'all'
      || (filters.readState === 'read' && notification.isRead)
      || (filters.readState === 'unread' && !notification.isRead);
    return categoryMatches && readMatches;
  });
}

export async function getUnreadNotificationCount(role: NotificationRecipientRole) {
  if (notificationMode !== 'mock') {
    const response = await apiClient.get<{ count: number }>('/api/notifications/unread-count');
    return response.data.count;
  }

  return mockNotifications(role).filter((notification) => !notification.isRead).length;
}

export async function markNotificationRead(role: NotificationRecipientRole, notificationId: string) {
  if (notificationMode !== 'mock') {
    await apiClient.patch(`/api/notifications/${notificationId}/read`);
    return;
  }

  saveMockNotifications(role, mockNotifications(role).map((notification) => (
    notification.id === notificationId ? { ...notification, isRead: true } : notification
  )));
}

export async function markAllNotificationsRead(role: NotificationRecipientRole) {
  if (notificationMode !== 'mock') {
    await apiClient.post('/api/notifications/mark-all-read');
    return;
  }

  saveMockNotifications(role, mockNotifications(role).map((notification) => ({ ...notification, isRead: true })));
}

export async function getNotificationPreferences(role: NotificationRecipientRole) {
  if (notificationMode !== 'mock') {
    const response = await apiClient.get<NotificationPreferences>('/api/notifications/preferences');
    return response.data;
  }

  return readStorage(`${preferencePrefix}${role}`, defaultPreferences);
}

export async function updateNotificationPreferences(role: NotificationRecipientRole, preferences: NotificationPreferences) {
  if (notificationMode !== 'mock') {
    const response = await apiClient.patch<NotificationPreferences>('/api/notifications/preferences', preferences);
    return response.data;
  }

  writeStorage(`${preferencePrefix}${role}`, preferences);
  return preferences;
}

export function notificationStreamUrl() {
  return notificationMode === 'mock' ? null : `${apiClient.defaults.baseURL}/api/notifications/stream`;
}
