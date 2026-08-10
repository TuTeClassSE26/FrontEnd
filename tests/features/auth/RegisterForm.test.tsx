import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test-utils/render';

const { registerMock } = vi.hoisted(() => ({
  registerMock: vi.fn(async (input: { email: string }) => ({
    status: 'pending_verification' as const,
    email: input.email,
    resendAvailableAt: new Date(Date.now() + 60_000).toISOString(),
  })),
}));

vi.mock('../../../src/features/auth/services/authApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/features/auth/services/authApi')>();
  return { ...actual, register: registerMock, startGoogleAuth: vi.fn() };
});

import { RegisterForm } from '../../../src/features/auth/components/RegisterForm';

describe('RegisterForm', () => {
  beforeEach(() => {
    registerMock.mockClear();
  });

  it('validates password policy, confirmation and terms', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />, { route: '/register' });

    await user.type(screen.getByLabelText('Họ và tên'), 'Nguyễn An');
    await user.type(screen.getByLabelText('Email'), 'an@example.com');
    await user.type(screen.getByLabelText('Mật khẩu'), 'weak');
    await user.type(screen.getByLabelText('Xác nhận mật khẩu'), 'different');
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));

    expect(await screen.findByText(/Mật khẩu phải có từ 8 đến 100 ký tự/)).toBeInTheDocument();
    expect(screen.getByText('Xác nhận mật khẩu không khớp.')).toBeInTheDocument();
    expect(screen.getByText(/Bạn cần đồng ý Điều khoản sử dụng/)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('submits the selected Student role with the unchanged JSON contract', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />, { route: '/register?role=teacher' });

    await user.click(screen.getByRole('radio', { name: /Học sinh/ }));
    await user.type(screen.getByLabelText('Họ và tên'), '  Nguyễn An  ');
    await user.type(screen.getByLabelText('Email'), 'AN@EXAMPLE.COM');
    await user.type(screen.getByLabelText('Mật khẩu'), 'Password1!');
    await user.type(screen.getByLabelText('Xác nhận mật khẩu'), 'Password1!');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Đăng ký' }));

    await waitFor(() => expect(registerMock).toHaveBeenCalledWith({
      role: 'student',
      fullName: 'Nguyễn An',
      email: 'an@example.com',
      password: 'Password1!',
      termsAccepted: true,
    }));
  });

  it('prevents duplicate submissions while registration is pending', async () => {
    let resolveRegistration!: (value: {
      status: 'pending_verification';
      email: string;
      resendAvailableAt: string;
    }) => void;
    registerMock.mockImplementationOnce(() => new Promise((resolve) => {
      resolveRegistration = resolve;
    }));

    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />, { route: '/register' });
    await user.type(screen.getByLabelText('Họ và tên'), 'Nguyễn An');
    await user.type(screen.getByLabelText('Email'), 'an@example.com');
    await user.type(screen.getByLabelText('Mật khẩu'), 'Password1!');
    await user.type(screen.getByLabelText('Xác nhận mật khẩu'), 'Password1!');
    await user.click(screen.getByRole('checkbox'));

    const submitButton = screen.getByRole('button', { name: 'Đăng ký' });
    await user.click(submitButton);
    await user.click(submitButton);
    expect(registerMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRegistration({
        status: 'pending_verification',
        email: 'an@example.com',
        resendAvailableAt: new Date(Date.now() + 60_000).toISOString(),
      });
      await Promise.resolve();
    });
  });
});
