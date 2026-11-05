import { useLocation } from 'react-router-dom'
import { ROUTES, studentAssignmentPath, studentChatPath, studentLearningPathPath } from '@/shared/constants/routes'
import { useProfileDetails } from '@/features/profile'
import { useChatUnreadSummary } from '@/features/chat/hooks/useChatUnreadSummary'
import { formatUnreadBadge } from '@/features/chat/services/chatAlertPolicy'
import { WorkspaceDock, type WorkspaceDockItem } from '@/shared/layouts/WorkspaceDock/WorkspaceDock'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'

export function StudentWorkspaceDock() {
  const location = useLocation()
  const profile = useProfileDetails()
  const unread = useChatUnreadSummary(profile.data?.userId)
  const classId = new URLSearchParams(location.search).get('classId')
  const overview = `${ROUTES.studentClasses}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const schedulesPath = `${ROUTES.studentSchedules}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const assignmentsPath = studentAssignmentPath(classId ?? undefined)
  const learningPath = studentLearningPathPath(classId ?? undefined)
  const chatBadge = formatUnreadBadge(unread.data?.totalUnread ?? 0)
  const materialsActive = location.pathname === ROUTES.studentDashboard && new URLSearchParams(location.search).get('section') === 'materials'
  const items: WorkspaceDockItem[] = [
    { label: 'Tổng quan', icon: <WorkspaceIcon name="grid" />, tone: 'blue', to: overview, end: true },
    { label: 'Lộ trình', icon: <WorkspaceIcon name="route" />, tone: 'amber', to: learningPath },
    { label: 'Lịch học', icon: <WorkspaceIcon name="calendar" />, tone: 'green', to: schedulesPath },
    { label: 'Bài tập', icon: <WorkspaceIcon name="file" />, tone: 'rose', to: assignmentsPath },
    { label: 'Tài liệu', icon: <WorkspaceIcon name="book" />, tone: 'violet', to: `${ROUTES.studentDashboard}?section=materials`, current: materialsActive },
    { label: 'Trao đổi', icon: <WorkspaceIcon name="message" />, tone: 'amber', to: studentChatPath(classId ?? undefined), badge: chatBadge },
  ]
  return <WorkspaceDock ariaLabel="Điều hướng nhanh học sinh" items={items} storageKey="studentDockCollapsed" compact />
}
