import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { TeacherOverviewPage } from '../../../src/pages/teacher/TeacherOverviewPage';
import { TeacherClassSettingsPage } from '../../../src/pages/teacher/TeacherClassSettingsPage';
import { TeacherClassApprovalRequestsPage } from '../../../src/pages/teacher/TeacherClassApprovalRequestsPage';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

const firstClassId = '55555555-5555-5555-5555-555555555501';
const secondClassId = '55555555-5555-5555-5555-555555555502';

function mockMyClasses() {
  server.use(
    http.get('http://localhost:8080/api/classes/mine', ({ request }) => {
      const classes = [
        { classId: firstClassId, className: 'Toán 9A', studentCount: 30, imageUrl: 'https://cdn.example/first-class.jpg', status: 'Active' },
        { classId: secondClassId, className: 'Web Foundation K12', studentCount: 24, imageUrl: null, status: 'Completed' },
      ];
      const status = new URL(request.url).searchParams.get('status');
      return HttpResponse.json(status ? classes.filter((item) => item.status === status) : classes);
    }),
    http.get(`http://localhost:8080/api/classes/${firstClassId}/invitations`, () => HttpResponse.json({
      classId: firstClassId, className: 'Toán 9A',
      items: [{ invitationId: '11111111-1111-1111-1111-111111111111', classId: firstClassId, inviteCode: '12345678', inviteLink: 'https://be.example/join/first-token', isActive: true, expiresAt: null, createdAt: '2026-08-13T00:00:00.000Z' }],
    })),
    http.get(`http://localhost:8080/api/classes/${secondClassId}/invitations`, () => HttpResponse.json({
      classId: secondClassId, className: 'Web Foundation K12',
      items: [{ invitationId: '22222222-2222-2222-2222-222222222222', classId: secondClassId, inviteCode: '87654321', inviteLink: 'https://be.example/join/second-token', isActive: true, expiresAt: null, createdAt: '2026-08-13T00:00:00.000Z' }],
    })),
    http.get(`http://localhost:8080/api/classes/${firstClassId}/todos`, () => HttpResponse.json([
      { todoId: 'todo-1', classId: firstClassId, title: 'Chấm bài kiểm tra', isCompleted: true, dueAt: null, createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null },
      { todoId: 'todo-2', classId: firstClassId, title: 'Chuẩn bị slide', isCompleted: false, dueAt: '2026-08-15T00:00:00.000Z', createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null },
    ])),
    http.get(`http://localhost:8080/api/classes/${secondClassId}/todos`, () => HttpResponse.json([])),
    http.get(`http://localhost:8080/api/classes/${firstClassId}/notes`, () => HttpResponse.json([
      { noteId: 'note-1', classId: firstClassId, content: 'Ghi chú lớp thật', createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null },
    ])),
    http.get(`http://localhost:8080/api/classes/${secondClassId}/notes`, () => HttpResponse.json([])),
    http.get('http://localhost:8080/api/classes/:classId/join-requests', ({ params }) => {
      const classId = String(params.classId);
      const isFirstClass = classId === firstClassId;
      return HttpResponse.json({
        classId,
        className: isFirstClass ? 'Toán 9A' : 'Web Foundation K12',
        items: isFirstClass
          ? [{ studentId: 'student-1', fullName: 'Nguyễn Minh Anh', email: 'minh-anh@example.test', avatarUrl: null, requestedAt: '2026-08-13T00:00:00.000Z' }]
          : [],
        page: 1,
        pageSize: 1,
        totalCount: isFirstClass ? 2 : 0,
      });
    }),
  );
}

function renderPage(route = '/teacher/overview') {
  mockMyClasses();
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/overview" element={<TeacherOverviewPage />} />
      <Route path="/teacher/classes/:classId/settings" element={<TeacherClassSettingsPage />} />
      <Route path="/teacher/classes/:classId/approval-requests" element={<TeacherClassApprovalRequestsPage />} />
      <Route path="/teacher/classes/new" element={<div>Tạo lớp mới</div>} />
      <Route path="/teacher/students" element={<div>Học viên</div>} />
      <Route path="/teacher/tuition" element={<div>Học phí</div>} />
    </Routes>,
    { route },
  );
}

describe('TeacherOverviewPage', () => {
  it('đổi lớp từ drawer và đóng drawer sau khi chọn', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('button', { name: /Tổng quan lớp Toán 9A/i })).toBeInTheDocument();
    expect(document.querySelector('.teacher-overview-title-chevron svg path')).toHaveAttribute('d', 'm6 9 6 6 6-6');
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    expect(screen.getByRole('heading', { name: 'Lớp của tôi' })).toBeInTheDocument();
    expect(screen.getByText('Đang hoạt động')).toBeInTheDocument();
    expect(screen.getByText('Đã hoàn thành')).toBeInTheDocument();
    const classImage = document.querySelector<HTMLImageElement>('.teacher-overview-class-card__image')!;
    expect(classImage.closest('.teacher-overview-class-card')).toHaveClass('teacher-overview-class-card--with-image');
    expect(document.querySelector('.teacher-overview-class-card--blue')).not.toHaveClass('teacher-overview-class-card--with-image');
    fireEvent.error(classImage);
    expect(classImage).toHaveStyle({ display: 'none' });
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));

    expect(screen.getByRole('button', { name: /Tổng quan lớp Web Foundation K12/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lớp của tôi' })).not.toBeInTheDocument();
  });

  it('đóng drawer bằng Escape và đổi sang ghi chú lấy từ Backend', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /Tổng quan lớp Toán 9A/i });
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Lớp của tôi' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ghi chú/i }));
    expect(await screen.findByText('Ghi chú lớp thật')).toBeInTheDocument();
  });

  it('cycles the class-status filter and uses the Backend-filtered list', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    const filter = screen.getByRole('button', { name: /Lọc lớp: Tất cả lớp/i });
    await user.click(filter);
    expect(await screen.findByRole('button', { name: /Lọc lớp: Đang hoạt động/i })).toBeInTheDocument();
    const classList = document.querySelector<HTMLElement>('.teacher-overview-class-list')!;
    expect(within(classList).getByRole('button', { name: /Toán 9A/i })).toBeInTheDocument();
    expect(within(classList).queryByRole('button', { name: /Web Foundation K12/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Lọc lớp: Đang hoạt động/i }));
    expect(await screen.findByRole('button', { name: /Lọc lớp: Đã hoàn thành/i })).toBeInTheDocument();
    expect(within(classList).getByRole('button', { name: /Web Foundation K12/i })).toBeInTheDocument();
    expect(within(classList).queryByRole('button', { name: /Toán 9A/i })).not.toBeInTheDocument();
  });

  it('điều hướng đến Create Class từ drawer', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /Tổng quan lớp Toán 9A/i });
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('link', { name: /Thêm lớp/i }));
    expect(screen.getByText('Tạo lớp mới')).toBeInTheDocument();
  });

  it('renders four KPIs and switches the real invitation with the selected class', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /12345678/ });
    expect(document.querySelectorAll('.teacher-overview-kpi')).toHaveLength(4);
    expect(screen.queryByText(/Tình trạng lớp học/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /12345678/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));
    await user.click(await screen.findByRole('button', { name: /87654321/ }));
    expect(screen.getByText('https://be.example/join/second-token')).toBeInTheDocument();
  });

  it('opens the class settings placeholder from the header', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('link', { name: /Cài đặt lớp/i });
    await user.click(screen.getByRole('link', { name: /Cài đặt lớp/i }));
    expect(screen.getByRole('heading', { name: /Cài đặt lớp/i })).toBeInTheDocument();
  });

  it('opens class settings from the invitation dialog', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /12345678/ });
    await user.click(screen.getByRole('button', { name: /12345678/ }));
    await user.click(screen.getByRole('link', { name: /Cài đặt mã mời/i }));
    expect(screen.getByRole('heading', { name: /Tạo mã mới/i })).toBeInTheDocument();
  });

  it('shows the real pending approval badge for the selected class and opens its approval requests page', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('link', { name: /Duyệt học sinh vào lớp/i });
    expect(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i })).toHaveTextContent('Duyệt');
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i })).toHaveTextContent('2');
    });
    await user.click(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i }));
    expect(await screen.findByRole('heading', { name: /Quản lý yêu cầu theo lớp/i })).toBeInTheDocument();
  });

  it('does not retain the previous class approval count after switching classes', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(document.querySelector('.teacher-overview-approval-link b')).toHaveTextContent('2');
    });
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));

    await waitFor(() => {
      expect(document.querySelector('.teacher-overview-approval-link b')).toBeNull();
    });
  });

  it('copies the invitation code and invitation link', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderPage();

    await screen.findByRole('button', { name: /12345678/ });
    await user.click(screen.getByRole('button', { name: /12345678/ }));
    await user.click(screen.getByRole('button', { name: 'Sao chép mã mời' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã sao chép mã mời');
    await user.click(screen.getByRole('button', { name: 'Sao chép link mời' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã sao chép link mời');

    expect(writeText).toHaveBeenNthCalledWith(1, '12345678');
    expect(writeText).toHaveBeenNthCalledWith(2, 'https://be.example/join/first-token');
  });

  it('keeps an unavailable classId out of the mock overview data', async () => {
    renderPage('/teacher/overview?classId=not-owned');
    expect(await screen.findByRole('heading', { name: 'Lớp đã chọn không khả dụng' })).toBeInTheDocument();
  });

  it('hiển thị todo thật, cho phép mở form thêm việc và tick hoàn thành', async () => {
    const user = userEvent.setup();
    const updateTodo = vi.fn(() => HttpResponse.json({ todoId: 'todo-2', classId: firstClassId, title: 'Chuẩn bị slide', isCompleted: true, dueAt: '2026-08-15T00:00:00.000Z', createdAt: '2026-08-13T00:00:00.000Z', updatedAt: null }));
    server.use(http.put(`http://localhost:8080/api/classes/${firstClassId}/todos/todo-2`, updateTodo));
    renderPage();

    expect(await screen.findByText('Chấm bài kiểm tra')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Đánh dấu chưa hoàn thành: Chấm bài kiểm tra/i })).toHaveClass('is-completed');
    expect(screen.getByRole('button', { name: /Đánh dấu hoàn thành: Chuẩn bị slide/i })).not.toHaveClass('is-completed');
    await user.click(screen.getByRole('button', { name: /Đánh dấu hoàn thành: Chuẩn bị slide/i }));
    expect(updateTodo).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Thêm việc cần làm' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Thêm việc cần làm');
    expect(screen.getByText('0/500')).toBeInTheDocument();
  });

  it('renders the note character count outside the textarea footer area', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Chấm bài kiểm tra');
    await user.click(screen.getByRole('button', { name: /Ghi chú/i }));
    await user.click(screen.getByRole('button', { name: 'Thêm ghi chú' }));
    expect(screen.getByText('0/2000')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Nội dung'), 'Nội dung mới');
    expect(screen.getByText('12/2000')).toBeInTheDocument();
  });
});
