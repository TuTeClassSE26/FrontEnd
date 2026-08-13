import { screen } from '@testing-library/react';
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
  server.use(http.get('http://localhost:8080/api/classes/mine', () => HttpResponse.json([
    { classId: firstClassId, className: 'Toán 9A', studentCount: 30, pendingApprovalCount: 3, imageUrl: null },
    { classId: secondClassId, className: 'Web Foundation K12', studentCount: 24, pendingApprovalCount: 0, imageUrl: null },
  ])));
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
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));

    expect(screen.getByRole('button', { name: /Tổng quan lớp Web Foundation K12/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lớp của tôi' })).not.toBeInTheDocument();
  });

  it('đóng drawer bằng Escape, đổi tab và chỉ dùng dữ liệu UI demo', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /Tổng quan lớp Toán 9A/i });
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Lớp của tôi' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ghi chú/i }));
    expect(screen.getByText(/Lớp đã cải thiện rõ rệt/)).toBeInTheDocument();
  });

  it('điều hướng đến Create Class từ drawer', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /Tổng quan lớp Toán 9A/i });
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('link', { name: /Thêm lớp/i }));
    expect(screen.getByText('Tạo lớp mới')).toBeInTheDocument();
  });

  it('renders four KPIs and switches the mock invitation with the selected class', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /9264 1880/ });
    expect(document.querySelectorAll('.teacher-overview-kpi')).toHaveLength(4);
    expect(screen.queryByText(/Tình trạng lớp học/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /9264 1880/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));
    await user.click(screen.getByRole('button', { name: /7348 2516/ }));
    expect(screen.getByText(`https://tuteclass.local/join/${secondClassId}`)).toBeInTheDocument();
  });

  it('opens the class settings placeholder from the header', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('link', { name: /Cài đặt lớp/i });
    await user.click(screen.getByRole('link', { name: /Cài đặt lớp/i }));
    expect(screen.getByText(/Chức năng xem, tạo và thay đổi mã mời/i)).toBeInTheDocument();
  });

  it('opens class settings from the invitation dialog', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /9264 1880/ });
    await user.click(screen.getByRole('button', { name: /9264 1880/ }));
    await user.click(screen.getByRole('link', { name: /Cài đặt mã mời/i }));
    expect(screen.getByRole('heading', { name: 'Cài đặt mã mời' })).toBeInTheDocument();
  });

  it('shows the pending approval badge and opens its approval requests page', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('link', { name: /Duyệt học sinh vào lớp/i });
    expect(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i })).toHaveTextContent('Duyệt');
    expect(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i })).toHaveTextContent('3');
    await user.click(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i }));
    expect(await screen.findByRole('heading', { name: /Quản lý yêu cầu theo lớp/i })).toBeInTheDocument();
  });

  it('copies the invitation code and invitation link', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderPage();

    await screen.findByRole('button', { name: /9264 1880/ });
    await user.click(screen.getByRole('button', { name: /9264 1880/ }));
    await user.click(screen.getByRole('button', { name: 'Sao chép mã mời' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã sao chép mã mời');
    await user.click(screen.getByRole('button', { name: 'Sao chép link mời' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã sao chép link mời');

    expect(writeText).toHaveBeenNthCalledWith(1, '9264 1880');
    expect(writeText).toHaveBeenNthCalledWith(2, `https://tuteclass.local/join/${firstClassId}`);
  });

  it('keeps an unavailable classId out of the mock overview data', async () => {
    renderPage('/teacher/overview?classId=not-owned');
    expect(await screen.findByRole('heading', { name: 'Lớp đã chọn không khả dụng' })).toBeInTheDocument();
  });
});
