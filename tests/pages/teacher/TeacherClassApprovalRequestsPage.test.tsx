import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test-utils/render';

const serviceMocks = vi.hoisted(() => ({
  getJoinRequests: vi.fn(),
  approveJoinRequest: vi.fn(),
  rejectJoinRequest: vi.fn(),
}));

vi.mock('../../../src/features/teaching/class-approvals/services/joinRequestsService', () => ({
  joinRequestsService: serviceMocks,
}));

import { TeacherClassApprovalRequestsPage } from '../../../src/pages/teacher/TeacherClassApprovalRequestsPage';

const mockListData = {
  classId: 'class-123',
  className: 'Toán 9A',
  items: [
    {
      studentId: 'student-1',
      fullName: 'Nguyễn Minh Anh',
      email: 'minhanh@gmail.com',
      avatarUrl: null,
      requestedAt: '2026-08-13T03:00:00Z',
      initials: 'MA',
      status: 'Pending' as const,
    },
    {
      studentId: 'student-2',
      fullName: 'Trần Bảo Long',
      email: 'baolong@gmail.com',
      avatarUrl: null,
      requestedAt: '2026-08-13T02:42:00Z',
      initials: 'TL',
      status: 'Pending' as const,
    },
  ],
  page: 1,
  pageSize: 20,
  totalCount: 2,
};

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/classes/:classId/approval-requests" element={<TeacherClassApprovalRequestsPage />} />
      <Route path="/teacher/overview" element={<div>Teacher Overview Target</div>} />
    </Routes>,
    { route: '/teacher/classes/class-123/approval-requests' },
  );
}

describe('TeacherClassApprovalRequestsPage', () => {
  beforeEach(() => {
    serviceMocks.getJoinRequests.mockReset().mockResolvedValue(mockListData);
    serviceMocks.approveJoinRequest.mockReset().mockResolvedValue({
      classId: 'class-123',
      studentId: 'student-1',
      classStudentId: 'cs-1',
      enrollmentStatus: 'Active',
      joinedAt: '2026-08-13T03:00:00Z',
      updatedAt: '2026-08-13T04:00:00Z',
    });
    serviceMocks.rejectJoinRequest.mockReset().mockResolvedValue({
      classId: 'class-123',
      studentId: 'student-2',
      classStudentId: 'cs-2',
      enrollmentStatus: 'Rejected',
      joinedAt: '2026-08-13T02:42:00Z',
      updatedAt: '2026-08-13T04:00:00Z',
    });
  });

  it('tải và hiển thị danh sách yêu cầu tham gia với dữ liệu thật', async () => {
    renderPage();
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(screen.getByText('Trần Bảo Long')).toBeInTheDocument();
    expect(screen.getByText('minhanh@gmail.com')).toBeInTheDocument();
    expect(screen.getByText('Hiển thị 1-2 / 2 yêu cầu')).toBeInTheDocument();
    expect(screen.getAllByText('Chờ duyệt')).toHaveLength(2);
  });

  it('thực hiện phê duyệt yêu cầu học sinh thành công', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Nguyễn Minh Anh');

    const approveButtons = screen.getAllByRole('button', { name: /Duyệt/ });
    await user.click(approveButtons[0]);

    await waitFor(() => {
      expect(serviceMocks.approveJoinRequest).toHaveBeenCalledWith('class-123', 'student-1');
    });
    expect(await screen.findByText('Duyệt bởi bạn')).toBeInTheDocument();
  });

  it('thực hiện từ chối yêu cầu học sinh thành công', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Trần Bảo Long');

    const rejectButtons = screen.getAllByRole('button', { name: /Từ chối/ });
    await user.click(rejectButtons[1]);

    await waitFor(() => {
      expect(serviceMocks.rejectJoinRequest).toHaveBeenCalledWith('class-123', 'student-2');
    });
    expect(await screen.findByText('Từ chối bởi bạn')).toBeInTheDocument();
  });

  it('điều hướng quay lại tổng quan lớp khi nhấn nút Quay lại', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Nguyễn Minh Anh');

    await user.click(screen.getByRole('button', { name: /Quay lại tổng quan lớp/ }));
    expect(await screen.findByText('Teacher Overview Target')).toBeInTheDocument();
  });

  it('đổi sắp xếp yêu cầu tham gia qua API params', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Nguyễn Minh Anh');

    await user.click(screen.getByRole('combobox', { name: /Sắp xếp/i }));
    await user.click(screen.getByText('Cũ nhất trước'));

    await waitFor(() => {
      expect(serviceMocks.getJoinRequests).toHaveBeenLastCalledWith(expect.objectContaining({
        sortBy: 'requestedAt',
        sortDirection: 'asc',
      }));
    });

    await user.click(screen.getByRole('combobox', { name: /Sắp xếp/i }));
    await user.click(screen.getByText('Mới nhất trước'));

    await waitFor(() => {
      expect(serviceMocks.getJoinRequests).toHaveBeenLastCalledWith(expect.objectContaining({
        sortBy: 'requestedAt',
        sortDirection: 'desc',
      }));
    });
  });
});
