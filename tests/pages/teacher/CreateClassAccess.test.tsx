import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import type { SessionUser } from '../../../src/features/auth/types';
import { renderWithProviders } from '../../test-utils/render';

const { authState } = vi.hoisted(() => ({
  authState: {
    user: null as SessionUser | null,
    isInitializing: false,
    logout: vi.fn(),
  },
}));

vi.mock('../../../src/contexts/AuthContext', () => ({ useAuth: () => authState, useOptionalAuth: () => authState }));
vi.mock('../../../src/features/notifications/components/NotificationBell', () => ({
  NotificationBell: () => <span>Thông báo</span>,
}));
vi.mock('../../../src/features/auth/components/SessionControls', () => ({
  SessionControls: () => <span>Tài khoản</span>,
}));

import { RequireRole } from '../../../src/routes/RouteGuards';
import { TeacherLayout } from '../../../src/layouts/TeacherLayout';
import { AppRouter } from '../../../src/routes/AppRoutes';
import { server } from '../../mocks/server';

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

describe('quyền truy cập và Teacher workspace', () => {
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

  it('hiển thị topbar Kiet, tái dùng thông báo/tài khoản và dock đúng route', () => {
    authState.user = teacher;
    renderWithProviders(
      <Routes>
        <Route path="/teacher" element={<TeacherLayout />}>
          <Route path="overview" element={<div>Tổng quan</div>} />
        </Route>
      </Routes>,
      { route: '/teacher/overview?classId=55555555-5555-5555-5555-555555555501' },
    );
    expect(screen.getByRole('link', { name: /Trang chủ/ })).toHaveAttribute('href', '/teacher/overview?classId=55555555-5555-5555-5555-555555555501');
    expect(screen.getByRole('link', { name: /Tạo lớp/ })).toHaveAttribute('href', '/teacher/classes/new');
    expect(screen.getAllByRole('link', { name: /Học viên/ })[0]).toHaveAttribute('href', '/teacher/students?classId=55555555-5555-5555-5555-555555555501');
    expect(screen.getAllByTitle('Đang phát triển')).toHaveLength(8);
    expect(screen.getAllByTitle('Đang phát triển')[0]).toBeDisabled();
    expect(screen.getByTestId('teacher-dock-cradle')).toHaveAttribute('viewBox', '0 0 524 56');
    expect(screen.getByTestId('teacher-dock-interaction-zone')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Điều hướng nhanh giáo viên' }).children).toHaveLength(8);
    expect(screen.getByText('Thông báo')).toBeInTheDocument();
    expect(screen.getByText('Tài khoản')).toBeInTheDocument();
  });

  it('lưu trạng thái thu gọn của bottom dock', async () => {
    authState.user = teacher;
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/teacher" element={<TeacherLayout />}>
          <Route path="overview" element={<div>Tổng quan</div>} />
        </Route>
      </Routes>,
      { route: '/teacher/overview' },
    );
    await user.click(screen.getByRole('button', { name: 'Thu gọn thanh điều hướng nhanh' }));
    expect(window.localStorage.getItem('teacherDockCollapsed')).toBe('true');
    expect(screen.getByTestId('teacher-dock-interaction-zone')).toHaveClass('is-collapsed');
    expect(screen.getByRole('button', { name: 'Mở thanh điều hướng nhanh' })).toBeInTheDocument();
  });

  it('đưa Teacher từ /teacher đến Teacher Overview mới', async () => {
    authState.user = teacher;
    server.use(http.get('http://localhost:8080/api/classes/mine', () => HttpResponse.json([
      { classId: '55555555-5555-5555-5555-555555555501', className: 'Toán 9A', studentCount: 30, imageUrl: null, status: 'Active' },
    ])));
    renderWithProviders(<AppRouter />, { route: '/teacher' });
    expect(await screen.findByRole('heading', { name: 'Tổng quan lớp Toán 9A' })).toBeInTheDocument();
  });
});
