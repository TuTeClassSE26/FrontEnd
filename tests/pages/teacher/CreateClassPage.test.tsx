import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  createInvitation: vi.fn(),
}));

vi.mock('../../../src/features/classes/services/createClassService', () => ({
  createClassService: serviceMocks,
}));

import { CreateClassPage } from '../../../src/pages/teacher/CreateClassPage';
import { QUERY_KEYS } from '../../../src/shared/constants/queryKeys';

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

const createdInvitation = {
  invitationId: 'inv-1',
  classId: 'class-1',
  inviteCode: '12345678',
  inviteToken: 'token123',
  inviteLink: 'http://localhost:8081/join-class?token=token123',
  maxUses: 10,
  usedCount: 0,
  expiresAt: null,
  isActive: true,
  createdByUserId: 'user-1',
  createdAt: '2026-08-12T07:00:00.000Z',
};

function validImageFile() {
  return new File([new Uint8Array(10 * 1024)], 'class.webp', { type: 'image/webp' });
}

function mockImageDecode({ fails = false } = {}) {
  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 800;
    naturalHeight = 600;

    set src(_: string) {
      queueMicrotask(() => {
        if (fails) this.onerror?.();
        else this.onload?.();
      });
    }
  }
  vi.stubGlobal('Image', MockImage);
}

function OverviewLocation() {
  const location = useLocation();
  return <div data-testid="teacher-overview-location">{location.pathname}{location.search}</div>;
}

function renderPage(queryClient?: QueryClient) {
  return renderWithProviders(
    <Routes>
      <Route path="/teacher/classes/new" element={<CreateClassPage />} />
      <Route path="/teacher/profile" element={<div>Teacher overview</div>} />
      <Route path="/teacher/overview" element={<OverviewLocation />} />
    </Routes>,
    { route: '/teacher/classes/new', queryClient },
  );
}

async function selectOption(user: ReturnType<typeof userEvent.setup>, label: RegExp, option: string) {
  const combobox = await screen.findByRole('combobox', { name: label });
  await user.click(combobox);
  await user.click(await screen.findByText(option, { selector: '.ant-select-item-option-content' }));
}

async function fillStepOne(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Tên lớp/), '  Toán   12A1  ');
  await selectOption(user, /Môn học/, 'Toán');
  await selectOption(user, /Khối lớp/, 'Lớp 12');
  await user.type(screen.getByLabelText('Mô tả lớp'), 'Ôn thi cuối kỳ');
}

async function goToStepTwo(user: ReturnType<typeof userEvent.setup>) {
  await fillStepOne(user);
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await screen.findByRole('switch', { name: 'Yêu cầu phê duyệt học sinh' });
}

describe('CreateClassPage', { timeout: 10000 }, () => {
  beforeEach(() => {
    serviceMocks.getOptions.mockReset().mockResolvedValue(options);
    serviceMocks.uploadImage.mockReset().mockResolvedValue('/uploads/classes/class.webp');
    serviceMocks.create.mockReset().mockResolvedValue(createdClass);
    serviceMocks.createInvitation.mockReset().mockResolvedValue(createdInvitation);
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:class-preview') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    mockImageDecode();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('giữ preview và điều hướng wizard hai bước với options từ Backend', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.queryByText(/Dữ liệu giả lập/)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tên lớp/), 'Vật lý 10');
    const preview = screen.getByLabelText('Xem trước và cấu hình mã mời');
    expect(within(preview).getByRole('heading', { name: 'Vật lý 10' })).toBeInTheDocument();
    await selectOption(user, /Khối lớp/, 'Lớp 12');
    expect(within(preview).getByText('Lớp 12')).toBeInTheDocument();
  });

  it('validate từng bước trước khi gọi service', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByText('Vui lòng nhập tên lớp.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn môn học.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn khối lớp.')).toBeInTheDocument();
    expect(serviceMocks.create).not.toHaveBeenCalled();
  });

  it('gửi payload đã trim, nullable và đảo đúng hai settings', async () => {
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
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
    expect(serviceMocks.createInvitation).toHaveBeenCalledWith('class-1', { maxUses: null, expiresAt: null });
  });

  it('upload ảnh trước và retry create không upload lại', async () => {
    serviceMocks.create
      .mockRejectedValueOnce(new CreateClassApiError('Máy chủ tạm thời lỗi.', { status: 500, traceId: 'trace-500' }))
      .mockResolvedValueOnce({ ...createdClass, imageUrl: '/uploads/classes/class.webp' });
    const user = userEvent.setup();
    const { container } = renderPage();
    await user.type(screen.getByLabelText(/Tên lớp/), 'Toán 12A1');
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(input, validImageFile());
    await waitFor(() => expect(screen.getByAltText('Ảnh lớp đã chọn')).toHaveAttribute('src', 'blob:class-preview'));
    await selectOption(user, /Môn học/, 'Toán');
    await selectOption(user, /Khối lớp/, 'Lớp 12');
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));

    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText(/Máy chủ tạm thời lỗi/)).toBeInTheDocument();
    expect(screen.getByText(/trace-500/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    expect(serviceMocks.uploadImage).toHaveBeenCalledTimes(1);
    expect(serviceMocks.create).toHaveBeenCalledTimes(2);
  });

  it('chặn ảnh hỏng trước preview, upload và tạo lớp', async () => {
    mockImageDecode({ fails: true });
    const user = userEvent.setup();
    const { container } = renderPage();
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    await user.upload(input, validImageFile());
    expect(await screen.findByText(/File ảnh không hợp lệ hoặc đã bị hỏng/i)).toBeInTheDocument();
    expect(screen.queryByAltText('Ảnh lớp đã chọn')).not.toBeInTheDocument();

    await fillStepOne(user);
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(screen.getByText(/File ảnh không hợp lệ hoặc đã bị hỏng/i)).toBeInTheDocument();
    expect(serviceMocks.uploadImage).not.toHaveBeenCalled();
    expect(serviceMocks.create).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Bỏ ảnh lỗi' }));
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(await screen.findByRole('switch', { name: 'Yêu cầu phê duyệt học sinh' })).toBeInTheDocument();
  });

  it('chống double-submit và map lỗi duplicate về tên lớp ở bước 1', async () => {
    let rejectCreate!: (error: Error) => void;
    serviceMocks.create.mockImplementationOnce(() => new Promise((_, reject) => { rejectCreate = reject; }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    const submit = screen.getByRole('button', { name: 'Tạo lớp học' });
    await user.click(submit);
    fireEvent.submit(submit.closest('form')!);
    expect(serviceMocks.create).toHaveBeenCalledTimes(1);
    await act(async () => rejectCreate(new CreateClassApiError('Conflict', { status: 409 })));
    expect(await screen.findByText('Bạn đã có một lớp với tên này.')).toBeInTheDocument();
  });

  it('map lỗi validation 400 về field không phân biệt casing', async () => {
    serviceMocks.create.mockRejectedValueOnce(new CreateClassApiError('Validation failed', {
      status: 400,
      fieldErrors: { GradeLevel: ['Khối lớp từ Backend không hợp lệ.'] },
    }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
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
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText(new RegExp(message))).toBeInTheDocument();
  });

  it('xóa subject và refetch options khi Backend trả 404', async () => {
    serviceMocks.create.mockRejectedValueOnce(new CreateClassApiError('Not found', { status: 404 }));
    const user = userEvent.setup();
    renderPage();
    await goToStepTwo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    expect(await screen.findByText('Môn học không còn tồn tại. Vui lòng chọn lại.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Môn học/ })).toHaveValue('');
    await waitFor(() => expect(serviceMocks.getOptions).toHaveBeenCalledTimes(2));
  });

  it('khôi phục draft hợp lệ, loại subject/grade đã biến mất và lưu lại thay đổi', async () => {
    window.sessionStorage.setItem('tuteclass.classes.create.draft', JSON.stringify({
      step: 1,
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
        maxUses: null,
        expiresAt: null,
      },
    }));
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByLabelText('Mô tả lớp')).toHaveValue('Đọc hiểu');
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /Môn học/ })).toHaveValue('');
      expect(screen.getByRole('combobox', { name: /Khối lớp/ })).toHaveValue('');
    });
    await user.type(screen.getByLabelText('Mô tả lớp'), ' nâng cao');
    await waitFor(() => expect(window.sessionStorage.getItem('tuteclass.classes.create.draft')).toContain('nâng cao'));
  });

  it('khôi phục success sau refresh, tạo lớp khác và mở đúng lớp mới tạo ở tổng quan', async () => {
    window.sessionStorage.setItem('tuteclass.classes.create.last-created', JSON.stringify(createdClass));
    const user = userEvent.setup();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(QUERY_KEYS.teacherClassesMine, []);
    renderPage(queryClient);
    expect(screen.getByRole('heading', { name: 'Tạo lớp thành công!' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tạo lớp khác/ }));
    expect(screen.getByRole('heading', { name: 'Tạo lớp học mới' })).toBeInTheDocument();

    await goToStepTwo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo lớp học' }));
    await screen.findByRole('heading', { name: 'Tạo lớp thành công!' });
    await user.click(screen.getByRole('button', { name: 'Về tổng quan' }));
    expect(await screen.findByTestId('teacher-overview-location')).toHaveTextContent('/teacher/overview?classId=class-1');
    expect(queryClient.getQueryState(QUERY_KEYS.teacherClassesMine)?.isInvalidated).toBe(true);
  });
});
