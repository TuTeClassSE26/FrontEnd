import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateClassError } from '../../../src/features/classes/types/errors';
import { renderWithProviders } from '../../test-utils/render';

const { createClassMock } = vi.hoisted(() => ({ createClassMock: vi.fn() }));

vi.mock('../../../src/features/classes/services/classesApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/features/classes/services/classesApi')>();
  return { ...actual, createClass: createClassMock, isMockClassMode: () => true };
});

import { CreateClassPage } from '../../../src/pages/teacher/CreateClassPage';

const mockResult = {
  classId: 'mock-class-1',
  className: 'Toán 9A',
  subjectId: 'mock-subject-math',
  subjectName: 'Toán',
  description: 'Ôn thi cuối kỳ',
  createdAt: '2026-08-11T00:00:00.000Z',
  status: 'mock' as const,
};

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/classes/new" element={<CreateClassPage />} />
      <Route path="/teacher/profile" element={<div>Teacher overview</div>} />
    </Routes>,
    { route: '/teacher/classes/new' },
  );
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Tên lớp/), 'Toán 9A');
  await user.click(screen.getByRole('combobox', { name: /Môn học/ }));
  await user.click(await screen.findByText('Toán', { selector: '.ant-select-item-option-content' }));
  await user.type(screen.getByLabelText('Mô tả'), 'Ôn thi cuối kỳ');
}

describe('CreateClassPage', () => {
  beforeEach(() => {
    createClassMock.mockReset();
    createClassMock.mockResolvedValue(mockResult);
  });

  it('hiển thị banner mock, đúng ba field và preview cập nhật trực tiếp', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByText('Dữ liệu giả lập – chưa gửi Backend')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(2);
    expect(screen.getByRole('combobox', { name: /Môn học/ })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tên lớp/), 'Vật lý 10');
    const preview = screen.getByLabelText('Xem trước thẻ lớp');
    expect(within(preview).getByRole('heading', { name: 'Vật lý 10' })).toBeInTheDocument();
    expect(within(preview).getByText(/Mô tả ngắn/)).toBeInTheDocument();
  });

  it('validate field trước khi gọi service', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Vui lòng nhập tên lớp.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn môn học.')).toBeInTheDocument();
    expect(createClassMock).not.toHaveBeenCalled();
  });

  it('chống double-submit, hiển thị loading và success', async () => {
    let resolveCreate!: (value: typeof mockResult) => void;
    createClassMock.mockImplementationOnce(() => new Promise((resolve) => { resolveCreate = resolve; }));
    const user = userEvent.setup();
    renderPage();
    await fillValidForm(user);
    const submit = screen.getByRole('button', { name: 'Tạo lớp học' });
    await user.click(submit);
    expect(await screen.findByRole('button', { name: /Đang tạo lớp/ })).toBeDisabled();
    fireEvent.submit(submit.closest('form')!);
    expect(createClassMock).toHaveBeenCalledTimes(1);

    await act(async () => { resolveCreate(mockResult); });
    expect(await screen.findByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tuteclass.classes.create.draft')).toBeNull();
    expect(window.sessionStorage.getItem('tuteclass.classes.mock.last-created')).not.toContain('password');
  });

  it('đưa duplicate vào field tên lớp', async () => {
    createClassMock.mockRejectedValueOnce(new CreateClassError('DUPLICATE_CLASS_NAME', 'Tên lớp đã tồn tại.'));
    const user = userEvent.setup();
    renderPage();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Tên lớp này đã tồn tại. Vui lòng chọn tên khác.')).toBeInTheDocument();
  });

  it('giữ dữ liệu khi lỗi mạng và cho phép thử lại', async () => {
    createClassMock
      .mockRejectedValueOnce(new Error('Không thể kết nối dịch vụ. Vui lòng thử lại.'))
      .mockResolvedValueOnce(mockResult);
    const user = userEvent.setup();
    renderPage();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Không thể kết nối dịch vụ. Vui lòng thử lại.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Tên lớp/)).toHaveValue('Toán 9A');
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    expect(createClassMock).toHaveBeenCalledTimes(2);
  });

  it('tự lưu draft sau 300 ms và khôi phục draft hợp lệ', async () => {
    window.sessionStorage.setItem('tuteclass.classes.create.draft', JSON.stringify({
      className: 'Ngữ văn 8', subjectId: 'mock-subject-literature', description: 'Đọc hiểu',
    }));
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByLabelText(/Tên lớp/)).toHaveValue('Ngữ văn 8');
    await user.type(screen.getByLabelText(/Tên lớp/), ' nâng cao');
    await waitFor(() => expect(window.sessionStorage.getItem('tuteclass.classes.create.draft')).toContain('nâng cao'), {
      timeout: 1000,
    });
  });

  it('khôi phục success sau refresh, tạo lớp khác và về tổng quan', async () => {
    window.sessionStorage.setItem('tuteclass.classes.mock.last-created', JSON.stringify(mockResult));
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tạo lớp khác/ }));
    expect(screen.getByRole('heading', { name: 'Tạo lớp học mới' })).toBeInTheDocument();

    window.sessionStorage.setItem('tuteclass.classes.mock.last-created', JSON.stringify(mockResult));
    // Mô phỏng success lại bằng cách submit để không cần remount Router.
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    await screen.findByRole('heading', { name: 'Tạo lớp thành công!' });
    await user.click(screen.getByRole('button', { name: 'Về tổng quan' }));
    expect(await screen.findByText('Teacher overview')).toBeInTheDocument();
  });

  it('yêu cầu xác nhận khi Hủy form có dữ liệu và xóa draft sau xác nhận', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText(/Tên lớp/), 'Toán 9A');
    await waitFor(() => expect(window.sessionStorage.getItem('tuteclass.classes.create.draft')).not.toBeNull());
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Thông tin đang nhập và bản nháp của bạn sẽ bị xóa.');
    await user.click(screen.getByRole('button', { name: 'Hủy tạo lớp' }));
    expect(await screen.findByText('Teacher overview')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tuteclass.classes.create.draft')).toBeNull();
  });
});
