import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { TeacherOverviewPage } from '../../../src/pages/teacher/TeacherOverviewPage';
import { renderWithProviders } from '../../test-utils/render';

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/overview" element={<TeacherOverviewPage />} />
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
});
