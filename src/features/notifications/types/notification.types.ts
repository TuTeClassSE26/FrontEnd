import {
  ROUTES,
  chatConversationPath,
  studentAssignmentPath,
  studentAttemptResultPath,
  studentLearningPathPath,
  studentSchedulePath,
  teacherAssignmentGradingPath,
} from '@/shared/constants/routes'

export type NotificationRole = 'Teacher' | 'Student'
export type NotificationGroup = 'membership' | 'schedule' | 'assignment' | 'submission' | 'result' | 'chat' | 'attendance' | 'material'

export interface AppNotification {
  id: string
  role: NotificationRole
  group: NotificationGroup
  title: string
  summary: string
  content: string
  relatedName: string
  createdAt: string
  readAt: string | null
  relatedEntityType?: string | null
  relatedEntityId?: string | null
  classId?: string | null
  conversationId?: string | null
}

/** @deprecated Use AppNotification. Kept for mock-store tests. */
export type MockNotification = AppNotification

export const notificationGroups: Record<NotificationGroup, string> = {
  membership: 'Tham gia lớp',
  schedule: 'Lịch học',
  assignment: 'Bài tập',
  submission: 'Bài nộp',
  result: 'Kết quả',
  chat: 'Nhắc trong chat',
  attendance: 'Điểm danh',
  material: 'Tài liệu',
}

export function isNotificationGroup(value: string): value is NotificationGroup {
  return value in notificationGroups
}

export function notificationChatPath(roleName: string, item: AppNotification) {
  if (item.group !== 'chat' || !item.classId || !item.conversationId || !item.relatedEntityId) return null
  return chatConversationPath(roleName, item.classId, item.conversationId, item.relatedEntityId)
}

function withParam(path: string, key: string, value: string) {
  return `${path}${path.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(value)}`
}

/** Page opened when a notification is clicked; null keeps the detail drawer. */
export function notificationTargetPath(roleName: string, item: AppNotification): string | null {
  const chatPath = notificationChatPath(roleName, item)
  if (chatPath) return chatPath

  const classId = item.classId ?? undefined
  const entityId = item.relatedEntityId ?? undefined
  const isTeacher = roleName === 'Teacher'

  switch (item.relatedEntityType) {
    case 'ClassSession':
      if (isTeacher) {
        if (!classId) return null
        const schedulePath = ROUTES.teacherClassSchedules(classId)
        return entityId ? withParam(schedulePath, 'sessionId', entityId) : schedulePath
      }
      if (!entityId) return null
      return withParam(studentSchedulePath(classId), 'sessionId', entityId)
    case 'Class':
      // Lớp đã kết thúc: học sinh mở trang tổng quan của lớp đó.
      if (item.group === 'membership') return !isTeacher && classId ? withParam(ROUTES.studentClasses, 'classId', classId) : null
      if (item.group !== 'schedule') return null
      if (isTeacher) return classId ? ROUTES.teacherClassSchedules(classId) : null
      return studentSchedulePath(classId)
    case 'LearningMaterial':
      return !isTeacher && classId ? withParam(ROUTES.studentMaterials, 'classId', classId) : null
    case 'Assignment':
      if (!entityId) return null
      return isTeacher
        ? teacherAssignmentGradingPath(entityId, classId)
        : withParam(studentAssignmentPath(classId), 'assignmentId', entityId)
    case 'AssignmentAttempt':
      if (isTeacher) {
        // The notification only carries the attempt id, not its assignment: open the class's assignment list.
        return classId ? withParam(ROUTES.teacherAssignments, 'classId', classId) : ROUTES.teacherAssignments
      }
      return entityId ? studentAttemptResultPath(entityId, classId) : null
    case 'LearningPath':
      if (isTeacher) return ROUTES.teacherLearningPath
      return entityId ? withParam(studentLearningPathPath(classId), 'pathId', entityId) : studentLearningPathPath(classId)
    case 'Student':
      if (!isTeacher || !entityId || !classId) return null
      return withParam(withParam(ROUTES.teacherStudents, 'classId', classId), 'studentId', entityId)
    case 'ClassStudent':
      if (isTeacher) {
        return item.group === 'membership' && classId ? ROUTES.teacherClassApprovals(classId) : null
      }
      return item.group === 'attendance' && classId
        ? withParam(ROUTES.studentClasses, 'classId', classId)
        : null
    default:
      return null
  }
}

export const notificationQueryKeys = {
  all: (userId: string) => ['notifications', userId] as const,
  list: (userId: string, page: number, pageSize: number, category: string, readStatus: string) =>
    [...notificationQueryKeys.all(userId), 'list', page, pageSize, category, readStatus] as const,
  unread: (userId: string) => [...notificationQueryKeys.all(userId), 'unread'] as const,
  detail: (userId: string, id: string) => [...notificationQueryKeys.all(userId), 'detail', id] as const,
}
