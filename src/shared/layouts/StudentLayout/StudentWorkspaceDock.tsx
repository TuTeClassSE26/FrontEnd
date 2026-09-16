import { useLocation } from 'react-router-dom'
import { ROUTES, studentAssignmentPath, studentChatPath } from '@/shared/constants/routes'
import { WorkspaceDock, type WorkspaceDockItem } from '@/shared/layouts/WorkspaceDock/WorkspaceDock'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'

export function StudentWorkspaceDock() {
  const location = useLocation()
  const classId = new URLSearchParams(location.search).get('classId')
  const overview = `${ROUTES.studentClasses}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const schedulesPath = `${ROUTES.studentSchedules}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const assignmentsPath = studentAssignmentPath(classId ?? undefined)
  const items: WorkspaceDockItem[] = [
    { label: 'Tổng quan', icon: <WorkspaceIcon name="grid" />, tone: 'blue', to: overview, end: true },
    { label: 'Lịch học', icon: <WorkspaceIcon name="calendar" />, tone: 'green', to: schedulesPath },
    { label: 'Bài tập', icon: <WorkspaceIcon name="file" />, tone: 'rose', to: assignmentsPath },
    { label: 'Tài liệu', icon: <WorkspaceIcon name="book" />, tone: 'violet' },
    { label: 'Trao đổi', icon: <WorkspaceIcon name="message" />, tone: 'amber', to: studentChatPath(classId ?? undefined) },
  ]
  return <WorkspaceDock ariaLabel="Điều hướng nhanh học sinh" items={items} storageKey="studentDockCollapsed" compact />
}
