export type NotificationRole = 'Teacher' | 'Student'
export type NotificationGroup = 'membership' | 'schedule' | 'assignment' | 'submission' | 'result'
export interface MockNotification {
  id: string
  role: NotificationRole
  group: NotificationGroup
  title: string
  summary: string
  content: string
  relatedName: string
  createdAt: string
  readAt: string | null
}
export const notificationGroups: Record<NotificationGroup, string> = {
  membership: 'Tham gia lớp', schedule: 'Lịch học', assignment: 'Bài tập mới', submission: 'Bài nộp', result: 'Kết quả',
}

