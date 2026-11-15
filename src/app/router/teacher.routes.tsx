import { type RouteObject } from 'react-router-dom'
import {
  ClassJoinRequestsPage,
  ClassStudentsPage,
  ClassSettingsPage,
  CreateClassPage,
  ProfilePage,
  TeacherNotificationsPage,
  TeacherOverviewPage,
  LearningPathPage,
  TeacherClassFeePage,
  TeacherDashboardPage,
  TeacherSubscriptionsPage,
  TeacherSchedulePage,
  TeacherClassSchedulePage,
  TeacherAssignmentListPage,
  TeacherChatPage,
  TeacherAssignmentGradingPage,
  TeacherRestoredAssignmentEditorPage,
  TeacherMockPrePublishAssignmentPage,
  TeacherAntiCheatReportPage,
  AssignmentUploadPage,
  AssignmentAiGeneratePage,
  AssignmentWorkflowPage,
  TeacherMaterialRepositoryPage,
} from '@/app/router/lazy.pages'
import { RoleGuard } from '@/shared/auth/RoleGuard'
import { ROLES } from '@/shared/constants/roles'
import { TeacherLayout } from '@/shared/layouts/TeacherLayout/TeacherLayout'

export const teacherRoutes: RouteObject[] = [
  {
    element: (
      <RoleGuard allowedRoles={[ROLES.teacher]}>
        <TeacherLayout />
      </RoleGuard>
    ),
    children: [
      { path: '/teacher/learning-path', element: <LearningPathPage /> },
      { path: '/classes', element: <TeacherOverviewPage /> },
      { path: '/classes/new', element: <CreateClassPage /> },
      { path: '/classes/students', element: <ClassStudentsPage /> },
      { path: '/classes/:classId/settings', element: <ClassSettingsPage /> },
      { path: '/classes/:classId/approval-requests', element: <ClassJoinRequestsPage /> },
      { path: '/teacher/notifications', element: <TeacherNotificationsPage /> },
      { path: '/teacher/dashboard', element: <TeacherDashboardPage /> },
      { path: '/teacher/tuition', element: <TeacherClassFeePage /> },
      { path: '/teacher/subscriptions', element: <TeacherSubscriptionsPage /> },
      { path: '/teacher/subscriptions/result', element: <TeacherSubscriptionsPage /> },
      { path: '/teacher/subscriptions/cancel', element: <TeacherSubscriptionsPage /> },
      { path: '/teacher/schedules', element: <TeacherSchedulePage /> },
      { path: '/classes/:classId/schedules', element: <TeacherClassSchedulePage /> },
      { path: '/teacher/assignments/:assignmentId/anti-cheat', element: <TeacherAntiCheatReportPage /> },
      { path: '/teacher/assignments', element: <TeacherAssignmentListPage /> },
      { path: '/teacher/chat', element: <TeacherChatPage /> },
      { path: '/teacher/assignments/:assignmentId/grading', element: <TeacherAssignmentGradingPage /> },
      { path: '/teacher/assignments/:assignmentId/restore-editor', element: <TeacherRestoredAssignmentEditorPage /> },
      { path: '/teacher/assignments/mock-drafts/pre-publish/editor', element: <TeacherMockPrePublishAssignmentPage /> },
      { path: '/teacher/materials', element: <TeacherMaterialRepositoryPage /> },
      { path: '/teacher/assignments/import', element: <AssignmentUploadPage /> },
      { path: '/teacher/assignments/ai-generate', element: <AssignmentAiGeneratePage /> },
      { path: '/teacher/assignments/imports/:jobId', element: <AssignmentWorkflowPage /> },
      { path: '/teacher/profile', element: <ProfilePage /> },
    ],
  },
]
