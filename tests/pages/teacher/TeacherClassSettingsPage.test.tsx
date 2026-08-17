import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassSettingsApiError } from '../../../src/features/teaching/class-settings/types/errors';
import type { ClassSettingsDetail } from '../../../src/features/teaching/class-settings/types/class-settings.types';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

const serviceMocks = vi.hoisted(() => ({
  getClassSettings: vi.fn(),
  updateClassSettings: vi.fn(),
  deleteClass: vi.fn(),
}));

const createClassServiceMock = vi.hoisted(() => ({
  getOptions: vi.fn().mockResolvedValue({
    subjects: [{ subjectId: 'sub-math', subjectName: 'Toán' }],
    gradeLevels: [
      { value: 'Grade9', label: '9', displayLabel: 'Lớp 9' },
      { value: 'Grade12', label: '12', displayLabel: 'Lớp 12' },
    ],
  }),
  uploadImage: vi.fn().mockResolvedValue('/uploads/classes/new-image.webp'),
}));

vi.mock('../../../src/features/teaching/class-settings/services/classSettingsService', () => ({
  classSettingsService: serviceMocks,
}));

vi.mock('../../../src/features/classes/services/createClassService', () => ({
  createClassService: createClassServiceMock,
}));

import { TeacherClassSettingsPage } from '../../../src/pages/teacher/TeacherClassSettingsPage';

const mockSettingsData: ClassSettingsDetail = {
  classId: 'class-123',
  className: 'Toán 9A',
  imageUrl: '/uploads/classes/math.jpg',
  subject: {
    subjectId: 'sub-math',
    subjectName: 'Toán',
  },
  gradeLevel: 'Grade9',
  description: 'Lớp Toán nâng cao',
  feeType: 'Monthly',
  feeAmount: 500000,
  status: 'Active',
  settings: {
    requireStudentApproval: true,
    allowStudentLeave: false,
    allowStudentViewGrades: true,
    allowFeedActivity: true,
    sessionDurationMinutes: 90,
  },
};

function LocationDisplay() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function renderPage(route = '/teacher/classes/class-123/settings') {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/classes/:classId/settings" element={<TeacherClassSettingsPage />} />
      <Route path="/teacher/overview" element={<><div>Teacher Overview Page</div><LocationDisplay /></>} />
    </Routes>,
    { route },
  );
}

describe('TeacherClassSettingsPage', () => {
  beforeEach(() => {
    serviceMocks.getClassSettings.mockReset().mockResolvedValue(mockSettingsData);
    serviceMocks.updateClassSettings.mockReset().mockResolvedValue(mockSettingsData);
    serviceMocks.deleteClass.mockReset().mockResolvedValue(undefined);
  });

  it('tải và pre-fill dữ liệu từ GET API lên màn hình cài đặt lớp', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: /Cài đặt lớp – Toán 9A/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByLabelText(/Tên lớp/)).toHaveValue('Toán 9A');
    });
    expect(screen.getByLabelText(/Môn học/)).toHaveValue('Toán');
    expect(screen.getByText(/Không thể sửa/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mô tả/)).toHaveValue('Lớp Toán nâng cao');
    expect(screen.getByLabelText(/Số tiền/)).toHaveValue('500.000');
  });

  it('chuyển tab theo URL anchor #invite-settings và nút bấm', async () => {
    server.use(
      http.get('http://localhost:8080/api/classes/class-123/invitations', () => {
        return HttpResponse.json({
          classId: 'class-123',
          className: 'Toán 9A',
          items: [],
        });
      }),
    );
    const user = userEvent.setup();
    renderPage('/teacher/classes/class-123/settings#invite-settings');

    expect(await screen.findByRole('heading', { name: 'Tạo mã mới' })).toBeInTheDocument();

    const classSettingsTab = screen.getByRole('tab', { name: /Cài đặt lớp/i });
    await user.click(classSettingsTab);
    expect(screen.getByRole('heading', { name: /Cài đặt lớp – Toán 9A/i })).toBeInTheDocument();
  });

  it('chỉnh sửa các trường dữ liệu và gọi API PUT khi lưu thay đổi', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/Tên lớp/);

    const classNameInput = screen.getByLabelText(/Tên lớp/);
    await user.clear(classNameInput);
    await user.type(classNameInput, 'Toán 9A Nâng Cao');

    const descInput = screen.getByLabelText(/Mô tả/);
    await user.clear(descInput);
    await user.type(descInput, 'Mô tả lớp mới');

    const saveButton = screen.getByRole('button', { name: 'Lưu thay đổi' });
    await user.click(saveButton);

    await waitFor(() => {
      expect(serviceMocks.updateClassSettings).toHaveBeenCalledWith('class-123', {
        className: 'Toán 9A Nâng Cao',
        imageUrl: '/uploads/classes/math.jpg',
        gradeLevel: 'Grade9',
        description: 'Mô tả lớp mới',
        feeType: 'Monthly',
        feeAmount: 500000,
        status: 'Active',
        settings: {
          requireStudentApproval: true,
          allowStudentLeave: false,
          allowStudentViewGrades: true,
          allowFeedActivity: true,
          sessionDurationMinutes: 90,
        },
      });
    });

    expect(await screen.findByText('Cập nhật cài đặt lớp thành công!')).toBeInTheDocument();
  });

  it('tự động đặt số tiền là 0 và disable input khi chọn hình thức Miễn phí', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/Tên lớp/);

    const freeRadio = screen.getByRole('radio', { name: /Miễn phí/i });
    await user.click(freeRadio);

    expect(screen.queryByText(/số tiền sẽ tự động được đặt là 0/i)).not.toBeInTheDocument();

    const feeAmountInput = screen.getByLabelText(/Số tiền/);
    expect(feeAmountInput).toHaveValue('0');
    expect(feeAmountInput).toBeDisabled();

    const saveButton = screen.getByRole('button', { name: 'Lưu thay đổi' });
    await user.click(saveButton);

    await waitFor(() => {
      expect(serviceMocks.updateClassSettings).toHaveBeenCalledWith(
        'class-123',
        expect.objectContaining({
          feeType: 'Free',
          feeAmount: 0,
        }),
      );
    });
  });

  it('prefill và gửi thời lượng một buổi cùng Class Settings', async () => {
    const user = userEvent.setup();
    renderPage();

    const durationInput = await screen.findByLabelText(/Thời lượng một buổi/i);
    expect(durationInput).toHaveValue('90');
    await user.clear(durationInput);
    await user.type(durationInput, '120');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => expect(serviceMocks.updateClassSettings).toHaveBeenCalledWith(
      'class-123',
      expect.objectContaining({ settings: expect.objectContaining({ sessionDurationMinutes: 120 }) }),
    ));
  });

  it('hiển thị cảnh báo ngay khi nhập thời lượng ngoài 15–240 phút', async () => {
    const user = userEvent.setup();
    renderPage();

    const durationInput = await screen.findByLabelText(/Thời lượng một buổi/i);
    await user.clear(durationInput);
    await user.type(durationInput, '10');

    expect(await screen.findByRole('alert')).toHaveTextContent(/15.*240/);
    expect(serviceMocks.updateClassSettings).not.toHaveBeenCalled();
  });

  it('quay lại đúng Class Overview đang được cấu hình', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('heading', { name: /Cài đặt lớp – Toán 9A/i });
    await user.click(screen.getByRole('button', { name: /Quay lại tổng quan lớp/i }));

    expect(await screen.findByText('Teacher Overview Page')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/teacher/overview?classId=class-123');
  });

  it('xóa ảnh đại diện gán imageUrl = null', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/Tên lớp/);

    const removeImgBtn = screen.getByRole('button', { name: 'Xóa ảnh' });
    await user.click(removeImgBtn);

    const saveButton = screen.getByRole('button', { name: 'Lưu thay đổi' });
    await user.click(saveButton);

    await waitFor(() => {
      expect(serviceMocks.updateClassSettings).toHaveBeenCalledWith(
        'class-123',
        expect.objectContaining({
          imageUrl: null,
        }),
      );
    });
  });

  it('xử lý lỗi 409 Conflict khi đặt trùng tên lớp', async () => {
    serviceMocks.updateClassSettings.mockRejectedValueOnce(
      new ClassSettingsApiError('Conflict', { status: 409 }),
    );
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/Tên lớp/);
    const saveButton = screen.getByRole('button', { name: 'Lưu thay đổi' });
    await user.click(saveButton);

    expect(await screen.findByText('Bạn đã có một lớp với tên này.')).toBeInTheDocument();
  });

  it('mở Modal xóa lớp và thực hiện DELETE thành công', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/Tên lớp/);

    const deleteBtn = screen.getByRole('button', { name: 'Xóa lớp' });
    await user.click(deleteBtn);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const confirmBtn = within(dialog).getByRole('button', { name: 'Xóa lớp' });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(serviceMocks.deleteClass).toHaveBeenCalledWith('class-123');
    });

    expect(await screen.findByText('Teacher Overview Page')).toBeInTheDocument();
  });
});
