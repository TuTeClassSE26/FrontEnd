import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { TeacherStudentsPage } from '../../../src/pages/teacher/TeacherStudentsPage';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

const classId = '55555555-5555-5555-5555-555555555501';
const secondClassId = '55555555-5555-5555-5555-555555555502';
const studentId = '22222222-2222-2222-2222-222222222202';
const endpoint = `http://localhost:8080/api/classes/${classId}/students`;

const payload = {
  classId, className: 'Lớp Toán 9A',
  summary: { totalStudents: 1, activeCount: 1, inactiveCount: 0, avgAttendance: { available: false }, avgScore: { available: false } },
  items: [{ studentId, fullName: 'Nguyễn Minh Anh', email: 'student@example.com', avatarUrl: null, enrollmentStatus: 'Active', joinedAt: '2026-08-01T00:00:00Z', metrics: { attendance: { available: false }, score: { available: false }, homework: { available: false }, fee: { available: false }, insight: { available: false } } }],
  page: 1, pageSize: 20, totalCount: 1,
};

function renderPage(route: string) {
  server.use(http.get('http://localhost:8080/api/classes/mine', () => HttpResponse.json([
    { classId, className: 'Lớp Toán 9A', studentCount: 1, imageUrl: null, status: 'Active' },
    { classId: secondClassId, className: 'Lớp Toán 9B', studentCount: 0, imageUrl: null, status: 'Active' },
  ])));
  return renderWithProviders(<Routes><Route path="/teacher/students" element={<TeacherStudentsPage />} /><Route path="/teacher/overview" element={<div>Tổng quan</div>} /></Routes>, { route });
}

describe('TeacherStudentsPage', () => {
  it('chooses the first owned class when classId is absent', async () => {
    const request = vi.fn();
    server.use(http.get(endpoint, () => { request(); return HttpResponse.json(payload); }));
    renderPage('/teacher/students');
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('hiển thị dữ liệu thật, filter và action chưa có API bị disabled', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json(payload)));
    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(screen.getAllByText('Chưa có dữ liệu').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Thêm học viên/ })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Lọc trạng thái' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Nhóm học lực' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Sắp xếp' })).toBeDisabled();
  });

  it('renders the vertical row action without opening Student Detail', async () => {
    const user = userEvent.setup();
    server.use(http.get(endpoint, () => HttpResponse.json(payload)));
    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Thao tác' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Thao tác với Nguyễn Minh Anh' }));
    expect(screen.queryByRole('dialog', { name: 'Chi tiết học viên' })).not.toBeInTheDocument();
  });

  it('mở popup đổi lớp từ nút 3 chấm và gửi request đổi lớp thành công', async () => {
    const user = userEvent.setup();
    const postMock = vi.fn();
    server.use(
      http.get(endpoint, () => HttpResponse.json(payload)),
      http.post(`http://localhost:8080/api/classes/${classId}/students/${studentId}/change-class`, async ({ request }) => {
        const body = await request.json();
        postMock(body);
        return HttpResponse.json({
          studentId,
          sourceClassId: classId,
          sourceClassName: 'Lớp Toán 9A',
          sourceStatus: 'Removed',
          targetClassId: secondClassId,
          targetClassName: 'Lớp Văn 9A',
          targetStatus: 'Active',
          joinedAt: '2026-08-14T00:00:00Z',
        });
      })
    );

    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();

    // Click 3-dots action menu
    await user.click(screen.getByRole('button', { name: 'Thao tác với Nguyễn Minh Anh' }));
    
    // Click "Đổi lớp" menu item
    const changeClassOption = await screen.findByText('Đổi lớp');
    await user.click(changeClassOption);

    // Modal pops up with title "Đổi lớp cho học viên"
    expect(await screen.findByRole('heading', { name: 'Đổi lớp cho học viên' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Lớp Toán 9B/ })).toBeInTheDocument();

    // Select target class and click "Xác nhận đổi lớp"
    await user.click(screen.getByRole('button', { name: /Xác nhận đổi lớp/ }));

    expect(postMock).toHaveBeenCalledWith({ targetClassId: secondClassId });
  });

  it('switches list/grid locally without issuing another students request', async () => {
    const user = userEvent.setup();
    const request = vi.fn();
    server.use(http.get(endpoint, () => { request(); return HttpResponse.json(payload); }));
    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(request).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Hiển thị dạng thẻ' }));
    expect(screen.getByRole('region', { name: 'Danh sách học viên dạng thẻ' })).toBeInTheDocument();
    expect(screen.getByText(/Tham gia 01\/08\/2026/)).toBeInTheDocument();
    expect(request).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Hiển thị dạng danh sách' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('changes class from the Student List selector and loads that class only', async () => {
    const user = userEvent.setup();
    const secondEndpoint = `http://localhost:8080/api/classes/${secondClassId}/students`;
    server.use(
      http.get(endpoint, () => HttpResponse.json(payload)),
      http.get(secondEndpoint, () => HttpResponse.json({ ...payload, classId: secondClassId, className: 'Lớp Toán 9B', items: [], totalCount: 0, summary: { ...payload.summary, totalStudents: 0, activeCount: 0 } })),
    );
    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Học viên lớp Lớp Toán 9A/i }));
    await user.click(screen.getByRole('button', { name: /Lớp Toán 9B/i }));
    expect(await screen.findByRole('button', { name: /Học viên lớp Lớp Toán 9B/i })).toBeInTheDocument();
    expect(await screen.findByText('Không có học viên phù hợp với bộ lọc hiện tại.')).toBeInTheDocument();
  });

  it('does not call the students endpoint for a class outside /mine', async () => {
    const request = vi.fn();
    server.use(http.get('http://localhost:8080/api/classes/:requestedClassId/students', () => { request(); return HttpResponse.json(payload); }));
    renderPage('/teacher/students?classId=not-owned');
    expect(await screen.findByRole('heading', { name: 'Lớp đã chọn không khả dụng' })).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it('opens Student Detail from the row, renders Backend detail and closes with Escape', async () => {
    const user = userEvent.setup();
    const detailRequest = vi.fn();
    server.use(
      http.get(endpoint, () => HttpResponse.json(payload)),
      http.get(`${endpoint}/${studentId}`, () => {
        detailRequest();
        return HttpResponse.json({
          classId, className: 'Lớp Toán 9A', gradeLevel: '9', studentId,
          fullName: 'Nguyễn Minh Anh', email: 'student@example.com', phone: '0900000000', avatarUrl: null,
          enrollmentStatus: 'Active', joinedAt: '2026-08-01T00:00:00Z',
          profile: { dateOfBirth: null, schoolName: 'THPT TuteClass', parentName: 'Nguyễn Văn A', parentPhone: null },
          summary: { score: { available: false }, attendance: { available: false }, rank: { available: false } },
          tabs: { overview: { available: false }, progress: { available: false }, homework: { available: false }, messages: { available: false }, tuition: { available: false }, notes: { available: false } },
        });
      }),
    );
    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(detailRequest).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Xem chi tiết Nguyễn Minh Anh' }));
    expect(await screen.findByRole('dialog', { name: 'Chi tiết học viên' })).toBeInTheDocument();
    expect(screen.getByText('THPT TuteClass')).toBeInTheDocument();
    expect(screen.getAllByText('Dữ liệu minh hoạ').length).toBeGreaterThan(0);
    expect(screen.getByText(/Email:/)).toBeInTheDocument();
    expect(screen.getByText(/SĐT phụ huynh:/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Tổng quan' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Bài tập' }));
    expect(screen.getByText('Danh sách bài tập và kết quả nộp bài sẽ hiển thị tại đây.')).toBeInTheDocument();
    expect(detailRequest).toHaveBeenCalledTimes(1);
    expect(detailRequest).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Chi tiết học viên' })).not.toBeInTheDocument();
  });

  it('opens Student Detail from Grid with keyboard', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(endpoint, () => HttpResponse.json(payload)),
      http.get(`${endpoint}/${studentId}`, () => HttpResponse.json({
        classId, className: 'Lớp Toán 9A', gradeLevel: '9', studentId,
        fullName: 'Nguyễn Minh Anh', email: 'student@example.com', phone: null, avatarUrl: null,
        enrollmentStatus: 'Active', joinedAt: '2026-08-01T00:00:00Z',
        profile: { dateOfBirth: null, schoolName: null, parentName: null, parentPhone: null },
        summary: { score: { available: false }, attendance: { available: false }, rank: { available: false } },
        tabs: { overview: { available: false }, progress: { available: false }, homework: { available: false }, messages: { available: false }, tuition: { available: false }, notes: { available: false } },
      })),
    );
    renderPage(`/teacher/students?classId=${classId}`);
    await screen.findByText('Nguyễn Minh Anh');
    await user.click(screen.getByRole('button', { name: 'Hiển thị dạng thẻ' }));
    const card = screen.getByRole('button', { name: 'Xem chi tiết Nguyễn Minh Anh' });
    card.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('dialog', { name: 'Chi tiết học viên' })).toBeInTheDocument();
  });
});
