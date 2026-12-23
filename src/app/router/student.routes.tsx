import type { RouteObject } from 'react-router-dom'
import { StudentChatPage, StudentNotificationsPage } from '@/app/router/lazy.pages'
import { ProfilePage, StudentAssignmentListPage, StudentAttemptPage, StudentAttemptResultPage, StudentClassesPage, StudentDashboardPage, StudentLearningPathPage, StudentMaterialsPage, StudentSchedulePage } from '@/app/router/lazy.pages'
import { RoleGuard } from '@/shared/auth/RoleGuard'
import { ROLES } from '@/shared/constants/roles'
import { StudentLayout } from '@/shared/layouts/StudentLayout/StudentLayout'

export const studentRoutes: RouteObject[] = [
  {
    element: (
      <RoleGuard allowedRoles={[ROLES.student]}>
        <StudentLayout />
      </RoleGuard>
    ),
    children: [
      { path: '/student/notifications', element: <StudentNotificationsPage /> },
      { path: '/student/classes', element: <StudentClassesPage /> },
      { path: '/student/dashboard', element: <StudentDashboardPage /> },
      { path: '/student/materials', element: <StudentMaterialsPage /> },
      { path: '/student/schedules', element: <StudentSchedulePage /> },
      { path: '/student/assignments', element: <StudentAssignmentListPage /> },
      { path: '/student/learning-path', element: <StudentLearningPathPage /> },
      { path: '/student/chat', element: <StudentChatPage /> },
      { path: '/student/assignments/:assignmentId/attempts/:attemptId', element: <StudentAttemptPage /> },
      { path: '/student/attempts/:attemptId/result', element: <StudentAttemptResultPage /> },
      { path: '/student/profile', element: <ProfilePage /> },
    ],
  },
]
