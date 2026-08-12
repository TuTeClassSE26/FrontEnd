import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateClassApiError } from '../../../src/features/classes/types/errors';
import type {
  CreateClassCommand,
  CreateClassOptions,
  CreatedClass,
} from '../../../src/features/classes/types/create-class.types';
import { renderWithProviders } from '../../test-utils/render';

const serviceMocks = vi.hoisted(() => ({
  getOptions: vi.fn(),
  uploadImage: vi.fn(),
  create: vi.fn(),
}));

vi.mock('../../../src/features/classes/services/createClassService', () => ({
  createClassService: serviceMocks,
}));

import { CreateClassPage } from '../../../src/pages/teacher/CreateClassPage';

const options: CreateClassOptions = {
  subjects: [{ subjectId: 'subject-math', subjectName: 'Toán' }],
  gradeLevels: [
    { value: 'Grade12', label: '12', displayLabel: 'Lớp 12' },
    { value: 'Other', label: 'Khác', displayLabel: 'Khác' },
  ],
};

const createdClass: CreatedClass = {
  classId: 'class-1',
  className: 'Toán 12A1',
  imageUrl: null,
  subject: options.subjects[0],
  gradeLevel: '12',
  description: 'Ôn thi cuối kỳ',
  status: 'Active',
  settings: {
    requireStudentApproval: true,
    allowStudentLeave: false,
    allowStudentViewGrades: true,
    allowFeedActivity: false,
  },
  createdAt: '2026-08-12T07:00:00.000Z',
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

async function goToStepTwo(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Tên lớp/), '  Toán   12A1  ');
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await screen.findByRole('combobox', { name: /Môn học/ });
}

async function selectOption(user: ReturnType<typeof userEvent.setup>, label: RegExp, option: string) {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByText(option, { selector: '.ant-select-item-option-content' }));
}

async function fillStepTwo(user: ReturnType<typeof userEvent.setup>) {
  await selectOption(user, /Môn học/, 'Toán');
  await selectOption(user, /Khối lớp/, 'Lớp 12');
  await user.type(screen.getByLabelText('Mô tả'), 'Ôn thi cuối kỳ');
}

describe('CreateClassPage', () => {
  beforeEach(() => {
    serviceMocks.getOptions.mockReset().mockResolvedValue(options);
    serviceMocks.uploadImage.mockReset().mockResolvedValue('/uploads/classes/class.webp');
    serviceMocks.create.mockReset().mockResolvedValue(createdClass);
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:class-preview') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  });

  it('giữ preview và điều hướng wizard hai bước với options từ Backend', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.queryByText(/Dữ liệu giả lập/)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tên lớp/), 'Vật lý 10');
    const preview = screen.getByLabelText('Xem trước thẻ lớp');
    expect(within(preview).getByRole('heading', { name: 'Vật lý 10' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByRole('combobox', { name: /Môn học/ })).toBeInTheDocument();
    await selectOption(user, /Khối lớp/, 'Lớp 12');
    expect(within(preview).getByText('Lớp 12')).toBeInTheDocument();
  });

  it('validate từng bước trước khi gọi service', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByText('Vui lòng nhập tên lớp.')).toBeInTheDocument();
    expect(serviceMocks.create).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Tên lớp/), 'Toán 12A1');
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    await screen.findByRole('combobox', { name: /Môn học/ });
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Vui lòng chọn môn học.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn khối lớp.')).toBeInTheDocument();
  });

  it('gửi payload đã trim, nullable và đảo đúng hai settings', async () => {
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    await fillStepTwo(user);
    await user.click(screen.getByRole('switch', { name: 'Yêu cầu phê duyệt học sinh' }));
    await user.click(screen.getByRole('switch', { name: 'Chặn học sinh tự rời lớp' }));
    await user.click(screen.getByRole('switch', { name: 'Cho phép học sinh xem bảng điểm' }));
    await user.click(screen.getByRole('switch', { name: 'Tắt hoạt động bảng tin' }));
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));

    expect(await screen.findByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    const expectedCommand: CreateClassCommand = {
      className: 'Toán 12A1',
      imageUrl: null,
      subjectId: 'subject-math',
      gradeLevel: 'Grade12',
      description: 'Ôn thi cuối kỳ',
      settings: {
        requireStudentApproval: true,
        allowStudentLeave: false,
        allowStudentViewGrades: true,
        allowFeedActivity: false,
      },
    };
    expect(serviceMocks.create).toHaveBeenCalledWith(expectedCommand);
  });

  it('upload ảnh trước và retry create không upload lại', async () => {
    serviceMocks.create
      .mockRejectedValueOnce(new CreateClassApiError('Máy chủ tạm thời lỗi.', { status: 500, traceId: 'trace-500' }))
      .mockResolvedValueOnce({ ...createdClass, imageUrl: '/uploads/classes/class.webp' });
    const user = userEvent.setup();
    const { container } = renderPage();
    await user.type(screen.getByLabelText(/Tên lớp/), 'Toán 12A1');
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(input, new File(['image'], 'class.webp', { type: 'image/webp' }));
    expect(screen.getByAltText('Xem trước ảnh lớp')).toHaveAttribute('src', 'blob:class-preview');
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    await fillStepTwo(user);

    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText(/Máy chủ tạm thời lỗi/)).toBeInTheDocument();
    expect(screen.getByText(/trace-500/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    expect(serviceMocks.uploadImage).toHaveBeenCalledTimes(1);
    expect(serviceMocks.create).toHaveBeenCalledTimes(2);
  });

  it('chống double-submit và map lỗi duplicate về tên lớp ở bước 1', async () => {
    let rejectCreate!: (error: Error) => void;
    serviceMocks.create.mockImplementationOnce(() => new Promise((_, reject) => { rejectCreate = reject; }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    await fillStepTwo(user);
    const submit = screen.getByRole('button', { name: 'Tạo lớp học' });
    await user.click(submit);
    fireEvent.submit(submit.closest('form')!);
    expect(serviceMocks.create).toHaveBeenCalledTimes(1);
    await act(async () => rejectCreate(new CreateClassApiError('Conflict', { status: 409 })));
    expect(await screen.findByText('Bạn đã có một lớp với tên này.')).toBeInTheDocument();
    expect(screen.getByText('Bước 1 / 2')).toBeInTheDocument();
  });

  it('map lỗi validation 400 về field không phân biệt casing', async () => {
    serviceMocks.create.mockRejectedValueOnce(new CreateClassApiError('Validation failed', {
      status: 400,
      fieldErrors: { GradeLevel: ['Khối lớp từ Backend không hợp lệ.'] },
    }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    await fillStepTwo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Khối lớp từ Backend không hợp lệ.')).toBeInTheDocument();
  });

  it.each([
    [401, 'Phiên đăng nhập đã hết hạn'],
    [403, 'không có quyền tạo lớp'],
  ])('xử lý status %s kể cả khi body không có field errors', async (status, message) => {
    serviceMocks.create.mockRejectedValueOnce(new CreateClassApiError('Request failed', { status }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    await fillStepTwo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText(new RegExp(message))).toBeInTheDocument();
  });

  it('xóa subject và refetch options khi Backend trả 404', async () => {
    serviceMocks.create.mockRejectedValueOnce(new CreateClassApiError('Not found', { status: 404 }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    await fillStepTwo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Môn học không còn tồn tại. Vui lòng chọn lại.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Môn học/ })).toHaveValue('');
    await waitFor(() => expect(serviceMocks.getOptions).toHaveBeenCalledTimes(2));
  });

  it('khôi phục draft hợp lệ, loại subject/grade đã biến mất và lưu lại thay đổi', async () => {
    window.sessionStorage.setItem('tuteclass.classes.create.draft', JSON.stringify({
      step: 2,
      values: {
        className: 'Ngữ văn 8',
        uploadedImageUrl: null,
        subjectId: 'removed-subject',
        gradeLevel: 'Grade8',
        description: 'Đọc hiểu',
        requireStudentApproval: false,
        preventStudentLeave: false,
        allowStudentViewGrades: false,
        disableFeed: false,
      },
    }));
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByLabelText('Mô tả')).toHaveValue('Đọc hiểu');
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /Môn học/ })).toHaveValue('');
      expect(screen.getByRole('combobox', { name: /Khối lớp/ })).toHaveValue('');
    });
    await user.type(screen.getByLabelText('Mô tả'), ' nâng cao');
    await waitFor(() => expect(window.sessionStorage.getItem('tuteclass.classes.create.draft')).toContain('nâng cao'));
  });

  it('khôi phục success sau refresh, tạo lớp khác và về tổng quan', async () => {
    window.sessionStorage.setItem('tuteclass.classes.create.last-created', JSON.stringify(createdClass));
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tạo lớp khác/ }));
    expect(screen.getByRole('heading', { name: 'Tạo lớp học mới' })).toBeInTheDocument();

    await goToStepTwo(user);
    await fillStepTwo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    await screen.findByRole('heading', { name: 'Tạo lớp thành công!' });
    await user.click(screen.getByRole('button', { name: 'Về tổng quan' }));
    expect(await screen.findByText('Teacher overview')).toBeInTheDocument();
  });
});
