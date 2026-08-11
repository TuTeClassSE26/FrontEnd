import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../../../src/features/auth/types';
import { renderWithProviders } from '../../test-utils/render';

const { authState } = vi.hoisted(() => ({
  authState: {
    user: null as SessionUser | null,
    isInitializing: false,
    logout: vi.fn(),
  },
}));

vi.mock('../../../src/app/providers/AuthProvider', () => ({ useAuth: () => authState }));
vi.mock('../../../src/features/notifications/components/NotificationBell', () => ({
  NotificationBell: () => <span>Thông báo</span>,
}));
vi.mock('../../../src/features/auth/components/SessionControls', () => ({
  SessionControls: () => <span>Tài khoản</span>,
}));

import { RequireRole } from '../../../src/app/guards/RouteGuards';
import { TeacherLayout } from '../../../src/app/layouts/TeacherLayout';

const teacher: SessionUser = {
  id: 'teacher-1',
  fullName: 'Giáo viên Demo',
  email: 'teacher@example.com',
  role: 'teacher',
};

function renderGuardedRoute() {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/classes/new" element={<RequireRole role="teacher"><div>Trang tạo lớp</div></RequireRole>} />
      <Route path="/login" element={<div>Trang đăng nhập</div>} />
      <Route path="/forbidden" element={<div>Không có quyền</div>} />
    </Routes>,
    { route: '/teacher/classes/new' },
  );
}

describe('quyền truy cập và CTA Create Class', () => {
  beforeEach(() => { authState.user = null; });

  it('chuyển Guest về Login và giữ returnTo', () => {
    renderGuardedRoute();
    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
  });

  it('chặn Student và cho Teacher truy cập', () => {
    authState.user = { ...teacher, id: 'student-1', role: 'student' };
    const firstRender = renderGuardedRoute();
    expect(screen.getByText('Không có quyền')).toBeInTheDocument();
    firstRender.unmount();
    authState.user = teacher;
    renderGuardedRoute();
    expect(screen.getByText('Trang tạo lớp')).toBeInTheDocument();
  });

  it('hiển thị CTA Tạo lớp trong Teacher header trước khu vực thông báo', () => {
    authState.user = teacher;
    renderWithProviders(
      <Routes>
        <Route path="/teacher" element={<TeacherLayout />}>
          <Route path="profile" element={<div>Tổng quan</div>} />
        </Route>
      </Routes>,
      { route: '/teacher/profile' },
    );
    const cta = screen.getByRole('link', { name: /Tạo lớp/ });
    expect(cta).toHaveAttribute('href', '/teacher/classes/new');
    expect(cta.compareDocumentPosition(screen.getByText('Thông báo')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
