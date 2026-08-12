import type { AppNotification, NotificationFilters, NotificationPreferences, NotificationRecipientRole } from '../types/notification.types';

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
const defaultPreferences: NotificationPreferences = { inAppEnabled: true, emailEnabled: true, frequency: 'instant' };

function readStorage<T>(key: string, fallback: T): T {
  try { const value = window.sessionStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
}
function writeStorage<T>(key: string, value: T) {
  try { window.sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* optional preview storage */ }
}
function readNotifications(role: NotificationRecipientRole) { return readStorage(`${storagePrefix}${role}`, initialNotifications[role]); }
function saveNotifications(role: NotificationRecipientRole, value: AppNotification[]) { writeStorage(`${storagePrefix}${role}`, value); }

export const mockNotificationService = {
  async getNotifications(role: NotificationRecipientRole, filters: NotificationFilters = {}) {
    return readNotifications(role).filter((item) => (!filters.category || item.category === filters.category)
      && (!filters.readState || filters.readState === 'all' || (filters.readState === 'read' ? item.isRead : !item.isRead)));
  },
  async getUnreadCount(role: NotificationRecipientRole) { return readNotifications(role).filter((item) => !item.isRead).length; },
  async markRead(role: NotificationRecipientRole, id: string) { saveNotifications(role, readNotifications(role).map((item) => item.id === id ? { ...item, isRead: true } : item)); },
  async markAllRead(role: NotificationRecipientRole) { saveNotifications(role, readNotifications(role).map((item) => ({ ...item, isRead: true }))); },
  async getPreferences(role: NotificationRecipientRole) { return readStorage(`${preferencePrefix}${role}`, defaultPreferences); },
  async updatePreferences(role: NotificationRecipientRole, preferences: NotificationPreferences) { writeStorage(`${preferencePrefix}${role}`, preferences); return preferences; },
};
