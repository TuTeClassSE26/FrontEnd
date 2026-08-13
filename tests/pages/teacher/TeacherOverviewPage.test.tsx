import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { TeacherOverviewPage } from '../../../src/pages/teacher/TeacherOverviewPage';
import { TeacherClassSettingsPage } from '../../../src/pages/teacher/TeacherClassSettingsPage';
import { TeacherClassApprovalRequestsPage } from '../../../src/pages/teacher/TeacherClassApprovalRequestsPage';
import { renderWithProviders } from '../../test-utils/render';

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/overview" element={<TeacherOverviewPage />} />
      <Route path="/teacher/classes/:classId/settings" element={<TeacherClassSettingsPage />} />
      <Route path="/teacher/classes/:classId/approval-requests" element={<TeacherClassApprovalRequestsPage />} />
      <Route path="/teacher/classes/new" element={<div>Tạo lớp mới</div>} />
      <Route path="/teacher/students" element={<div>Học viên</div>} />
      <Route path="/teacher/tuition" element={<div>Học phí</div>} />
    </Routes>,
    { route: '/teacher/overview' },
  );
}

describe('TeacherOverviewPage', () => {
  it('đổi lớp từ drawer và đóng drawer sau khi chọn', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(document.querySelector('.teacher-overview-title-chevron svg path')).toHaveAttribute('d', 'm6 9 6 6 6-6');
    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    expect(screen.getByRole('heading', { name: 'Lớp của tôi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));

    expect(screen.getByRole('button', { name: /Tổng quan lớp Web Foundation K12/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lớp của tôi' })).not.toBeInTheDocument();
    expect(screen.getByText('23 /24')).toBeInTheDocument();
  });

  it('đóng drawer bằng Escape, đổi tab và chỉ dùng dữ liệu UI demo', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    renderPage();

    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('heading', { name: 'Lớp của tôi' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ghi chú/i }));
    expect(screen.getByText(/Lớp đã cải thiện rõ rệt/)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('điều hướng đến Create Class từ drawer', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('link', { name: /Thêm lớp/i }));
    expect(screen.getByText('Tạo lớp mới')).toBeInTheDocument();
  });

  it('renders four KPIs and switches the mock invitation with the selected class', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(document.querySelectorAll('.teacher-overview-kpi')).toHaveLength(4);
    expect(screen.queryByText(/Tình trạng lớp học/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /9264 1880/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tổng quan lớp Toán 9A/i }));
    await user.click(screen.getByRole('button', { name: /Web Foundation K12/i }));
    await user.click(screen.getByRole('button', { name: /7348 2516/ }));
    expect(screen.getByText('https://tuteclass.local/join/WEBK12-02')).toBeInTheDocument();
  });

  it('opens the class settings placeholder from the header', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('link', { name: /Cài đặt lớp/i }));
    expect(screen.getByText(/Chức năng xem, tạo và thay đổi mã mời/i)).toBeInTheDocument();
  });

  it('opens class settings from the invitation dialog', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /9264 1880/ }));
    await user.click(screen.getByRole('link', { name: /Cài đặt mã mời/i }));
    expect(screen.getByRole('heading', { name: 'Cài đặt mã mời' })).toBeInTheDocument();
  });

  it('shows the pending approval badge and opens its approval requests page', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i })).toHaveTextContent('2');
    await user.click(screen.getByRole('link', { name: /Duyệt học sinh vào lớp/i }));
    expect(await screen.findByRole('heading', { name: /Quản lý yêu cầu theo lớp/i })).toBeInTheDocument();
  });

  it('copies the invitation code and invitation link', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderPage();

    await user.click(screen.getByRole('button', { name: /9264 1880/ }));
    await user.click(screen.getByRole('button', { name: 'Sao chép mã mời' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã sao chép mã mời');
    await user.click(screen.getByRole('button', { name: 'Sao chép link mời' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã sao chép link mời');

    expect(writeText).toHaveBeenNthCalledWith(1, '9264 1880');
    expect(writeText).toHaveBeenNthCalledWith(2, 'https://tuteclass.local/join/TOAN9A-01');
  });
});
