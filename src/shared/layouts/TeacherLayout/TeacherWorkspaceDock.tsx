import { useLocation } from 'react-router-dom'
import { ROUTES, teacherAssignmentsPath, teacherChatPath, teacherDashboardPath, teacherOverviewPath } from '@/shared/constants/routes'
import { useProfileDetails } from '@/features/profile'
import { useChatUnreadSummary } from '@/features/chat/hooks/useChatUnreadSummary'
import { formatUnreadBadge } from '@/features/chat/services/chatAlertPolicy'
import { WorkspaceDock, type WorkspaceDockItem } from '@/shared/layouts/WorkspaceDock/WorkspaceDock'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'

export function TeacherWorkspaceDock() {
  const location = useLocation()
  const profile = useProfileDetails()
  const unread = useChatUnreadSummary(profile.data?.userId)
  const classId = new URLSearchParams(location.search).get('classId')
  const overviewPath = teacherOverviewPath(classId ?? undefined)
  const schedulesPath = `${ROUTES.teacherSchedules}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const studentsPath = `${ROUTES.teacherStudents}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const assignmentsPath = teacherAssignmentsPath(classId ?? undefined)
  const chatBadge = formatUnreadBadge(unread.data?.totalUnread ?? 0)

  const items: WorkspaceDockItem[] = [
    { label: 'Tổng quan', icon: <WorkspaceIcon name="grid" />, tone: 'blue', to: overviewPath, end: true },
    { label: 'Lịch dạy', icon: <WorkspaceIcon name="calendar" />, tone: 'green', to: schedulesPath },
    { label: 'Học viên', icon: <WorkspaceIcon name="people" />, tone: 'rose', to: studentsPath },
    { label: 'Dashboard', icon: <WorkspaceIcon name="card" />, tone: 'amber', to: teacherDashboardPath(classId ?? undefined) },
    { label: 'Bài tập', icon: <WorkspaceIcon name="file" />, tone: 'violet', to: assignmentsPath },
    { label: 'Tài liệu', icon: <WorkspaceIcon name="book" />, tone: 'blue' },
    { label: 'Trao đổi', icon: <WorkspaceIcon name="message" />, tone: 'green', to: teacherChatPath(classId ?? undefined), badge: chatBadge },
    { label: 'Trợ lý AI', icon: <WorkspaceIcon name="sparkles" />, tone: 'violet' },
  ]
  return <WorkspaceDock ariaLabel="Điều hướng nhanh giáo viên" items={items} storageKey="teacherDockCollapsed" />
}
