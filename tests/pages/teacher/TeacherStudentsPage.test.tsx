import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { TeacherStudentsPage } from '../../../src/pages/teacher/TeacherStudentsPage';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

const classId = '55555555-5555-5555-5555-555555555501';
const endpoint = `http://localhost:8080/api/classes/${classId}/students`;

const payload = {
  classId, className: 'Lớp Toán 9A',
  summary: { totalStudents: 1, activeCount: 1, inactiveCount: 0, avgAttendance: { available: false }, avgScore: { available: false } },
  items: [{ studentId: '22222222-2222-2222-2222-222222222202', fullName: 'Nguyễn Minh Anh', email: 'student@example.com', avatarUrl: null, enrollmentStatus: 'Active', joinedAt: '2026-08-01T00:00:00Z', metrics: { attendance: { available: false }, score: { available: false }, homework: { available: false }, fee: { available: false }, insight: { available: false } } }],
  page: 1, pageSize: 20, totalCount: 1,
};

function renderPage(route: string) {
  return renderWithProviders(<Routes><Route path="/teacher/students" element={<TeacherStudentsPage />} /><Route path="/teacher/overview" element={<div>Tổng quan</div>} /></Routes>, { route });
}

describe('TeacherStudentsPage', () => {
  it('không gọi API khi thiếu classId', () => {
    const request = vi.fn();
    server.use(http.get('http://localhost:8080/api/classes/:classId/students', request));
    renderPage('/teacher/students');
    expect(screen.getByRole('heading', { name: 'Chưa chọn lớp học' })).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it('hiển thị dữ liệu thật, filter và action chưa có API bị disabled', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json(payload)));
    renderPage(`/teacher/students?classId=${classId}`);
    expect(await screen.findByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(screen.getAllByText('Chưa có dữ liệu').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Thêm học viên/ })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Lọc trạng thái' })).toBeInTheDocument();
  });
});
