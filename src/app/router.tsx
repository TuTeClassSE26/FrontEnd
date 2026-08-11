import { lazy, Suspense } from 'react';
import { Spin } from 'antd';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { StudentLayout } from './layouts/StudentLayout';
import { TeacherLayout } from './layouts/TeacherLayout';
import { RequireGuest, RequireRole } from './guards/RouteGuards';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { ProfilePage } from '../pages/shared/ProfilePage';
import { ForgotPasswordPage } from '../pages/public/ForgotPasswordPage';
import { HealthPage } from '../pages/public/HealthPage';
import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import { ResetPasswordPage } from '../pages/public/ResetPasswordPage';
import { AuthCallbackPage } from '../pages/public/AuthCallbackPage';
import { MockGoogleOAuthPage } from '../pages/public/MockGoogleOAuthPage';
import { LegalPlaceholderPage } from '../pages/public/LegalPlaceholderPage';
import { CheckEmailPage } from '../pages/public/CheckEmailPage';
import { MockEmailInboxPage } from '../pages/public/MockEmailInboxPage';
import { VerifyEmailPage } from '../pages/public/VerifyEmailPage';
import { ForbiddenPage } from '../pages/public/ForbiddenPage';
import { StudentNotificationsPage } from '../pages/student/StudentNotificationsPage';
import { TeacherStudentsPage } from '../pages/teacher/TeacherStudentsPage';
import { TeacherNotificationsPage } from '../pages/teacher/TeacherNotificationsPage';
import { CreateClassPage } from '../pages/teacher/CreateClassPage';
import { isMockAuthMode } from '../features/auth/services/authApi';

const TeacherTuitionPage = lazy(() => import('../pages/teacher/TeacherTuitionPage').then((module) => ({
  default: module.TeacherTuitionPage,
})));

export function AppRouter() {
  return (
    <Suspense fallback={<div className="route-loader"><Spin size="large" /></div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="login" element={<RequireGuest><LoginPage /></RequireGuest>} />
          <Route path="register" element={<RequireGuest><RegisterPage /></RequireGuest>} />
          <Route path="register/check-email" element={<RequireGuest><CheckEmailPage /></RequireGuest>} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="health" element={<HealthPage />} />
          <Route path="auth/callback" element={isMockAuthMode() ? <AuthCallbackPage /> : <Navigate to="/login" replace />} />
          <Route path="auth/google/mock" element={isMockAuthMode() ? <MockGoogleOAuthPage /> : <Navigate to="/login" replace />} />
          <Route path="auth/email/mock" element={<RequireGuest><MockEmailInboxPage /></RequireGuest>} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="terms" element={<LegalPlaceholderPage title="Điều khoản sử dụng" />} />
          <Route path="privacy" element={<LegalPlaceholderPage title="Chính sách bảo mật" />} />
          <Route path="forbidden" element={<ForbiddenPage />} />
        </Route>

        <Route path="student" element={<RequireRole role="student"><StudentLayout /></RequireRole>}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="notifications" element={<StudentNotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="teacher" element={<RequireRole role="teacher"><TeacherLayout /></RequireRole>}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="students" element={<TeacherStudentsPage />} />
          <Route path="tuition" element={<TeacherTuitionPage />} />
          <Route path="notifications" element={<TeacherNotificationsPage />} />
          <Route path="classes/new" element={<CreateClassPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
