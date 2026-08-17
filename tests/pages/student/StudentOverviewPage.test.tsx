import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { StudentOverviewPage } from '../../../src/pages/student/StudentOverviewPage';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

const classA = '55555555-5555-5555-5555-555555555501';
const classB = '55555555-5555-5555-5555-555555555502';

function LocationDisplay() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function overviewPayload(classId: string) {
  const isClassB = classId === classB;
  return {
    selectedClassId: classId,
    classes: [
      { classId: classA, className: 'Toán 9A', subjectName: 'Toán học', gradeLevel: '9', teacherDisplayName: 'Cô Nguyễn Lan', enrollmentStatus: 'Active' },
      { classId: classB, className: 'Tiếng Anh 9B', subjectName: 'Tiếng Anh', gradeLevel: '9', teacherDisplayName: 'Thầy Trần Hoàng', enrollmentStatus: 'Active' },
    ],
    overview: { classId, className: isClassB ? 'Tiếng Anh 9B' : 'Toán 9A', teacherDisplayName: isClassB ? 'Thầy Trần Hoàng' : 'Cô Nguyễn Lan' },
  };
}

function renderPage(route = '/student/overview') {
  server.use(http.get('http://localhost:8080/api/classes/:resource', ({ request, params }) => {
    if (params.resource !== 'student-overview') return;
    const classId = new URL(request.url).searchParams.get('classId') ?? classA;
    return HttpResponse.json(overviewPayload(classId));
  }));
  server.use(http.get('http://localhost:8080/api/classes/:classId/todos', ({ params }) => HttpResponse.json([
    { todoId: `todo-${String(params.classId)}`, classId: String(params.classId), title: `Việc của lớp ${String(params.classId)}`, isCompleted: false, dueAt: null, createdAt: '2026-08-14T00:00:00.000Z', updatedAt: null },
  ])));
  return renderWithProviders(<Routes><Route path="/student/overview" element={<><StudentOverviewPage /><LocationDisplay /></>} /></Routes>, { route });
}

describe('StudentOverviewPage', () => {
  it('selects the Backend default class into the URL when classId is absent', async () => {
    renderPage();
    expect(await screen.findByRole('button', { name: /Toán 9A/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(`?classId=${classA}`));
  });

  it('opens the class drawer and changes the selected class URL', async () => {
    const user = userEvent.setup();
    renderPage(`/student/overview?classId=${classA}`);
    await screen.findByRole('button', { name: /Toán 9A/ });
    await user.click(screen.getByRole('button', { name: /Toán 9A/ }));
    expect(screen.getByRole('heading', { name: 'Lớp của tôi' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tiếng Anh 9B/ }));
    expect(await screen.findByRole('button', { name: /Tiếng Anh 9B/ })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(`?classId=${classB}`);
  });

  it('hiển thị nguyên tên giáo viên từ dữ liệu lớp, không tự thêm tiền tố', async () => {
    const user = userEvent.setup();
    renderPage(`/student/overview?classId=${classA}`);

    expect(await screen.findByText(/với Cô Nguyễn Lan\./i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Toán 9A/i }));
    await user.click(screen.getByRole('button', { name: /Tiếng Anh 9B/i }));
    expect(await screen.findByText(/với Thầy Trần Hoàng\./i)).toBeInTheDocument();
  });

  it('keeps the existing six Student dock items', async () => {
    renderPage(`/student/overview?classId=${classA}`);
    await screen.findByRole('button', { name: /Toán 9A/ });
    expect(screen.getByLabelText('Điều hướng nhanh học viên')).toHaveTextContent('');
    expect(screen.getAllByTitle(/Tổng quan|Lịch học|Bài tập|Tài liệu|Trao đổi|Trợ lý AI/)).toHaveLength(6);
  });

  it('shows an explicit state instead of silently falling back for an unavailable classId', async () => {
    renderPage('/student/overview?classId=not-owned');
    expect(await screen.findByRole('heading', { name: 'Lớp đã chọn không khả dụng' })).toBeInTheDocument();
  });

  it('loads todos for the class selected in the URL and does not keep the previous class list', async () => {
    const user = userEvent.setup();
    renderPage(`/student/overview?classId=${classA}`);
    expect(await screen.findByText(`Việc của lớp ${classA}`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Toán 9A/ }));
    await user.click(screen.getByRole('button', { name: /Tiếng Anh 9B/ }));
    expect(await screen.findByText(`Việc của lớp ${classB}`)).toBeInTheDocument();
    expect(screen.queryByText(`Việc của lớp ${classA}`)).not.toBeInTheDocument();
  });

  it('cycles the class status filter button in student class drawer', async () => {
    const user = userEvent.setup();
    renderPage(`/student/overview?classId=${classA}`);
    await screen.findByRole('button', { name: /Toán 9A/ });
    await user.click(screen.getByRole('button', { name: /Toán 9A/ }));

    const filterButton = screen.getByRole('button', { name: /Lọc lớp: Tất cả lớp/i });
    expect(filterButton).toBeInTheDocument();

    await user.click(filterButton);
    expect(await screen.findByRole('button', { name: /Lọc lớp: Đang hoạt động/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Lọc lớp: Đang hoạt động/i }));
    expect(await screen.findByRole('button', { name: /Lọc lớp: Đã hoàn thành/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Lọc lớp: Đã hoàn thành/i }));
    expect(await screen.findByRole('button', { name: /Lọc lớp: Tất cả lớp/i })).toBeInTheDocument();
  });

  it('opens the class members modal when clicking "Danh sách lớp"', async () => {
    const user = userEvent.setup();
    renderPage(`/student/overview?classId=${classA}`);
    const membersBtn = await screen.findByRole('button', { name: /Danh sách lớp/i });
    expect(membersBtn).toBeInTheDocument();
    await user.click(membersBtn);
    expect(await screen.findByRole('heading', { name: 'Danh sách thành viên lớp' })).toBeInTheDocument();
  });
});
