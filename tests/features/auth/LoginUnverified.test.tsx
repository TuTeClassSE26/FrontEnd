import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../src/app/providers/AuthProvider';
import { LoginForm } from '../../../src/features/auth/components/LoginForm';
import { register } from '../../../src/features/auth/services/authApi';
import { renderWithProviders } from '../../test-utils/render';

describe('manual login for an unverified account', () => {
  it('does not create a session and routes the user to check-email', async () => {
    await register({
      role: 'student',
      fullName: 'Nguyễn Minh An',
      email: 'pending@example.com',
      password: 'Password1!',
      termsAccepted: true,
    });

    const user = userEvent.setup();
    renderWithProviders(
      <AuthProvider>
        <Routes>
          <Route path="login" element={<LoginForm />} />
          <Route path="register/check-email" element={<div>Check email destination</div>} />
        </Routes>
      </AuthProvider>,
      { route: '/login' },
    );

    await user.type(screen.getByLabelText('Email'), 'PENDING@EXAMPLE.COM');
    await user.type(screen.getByLabelText('Mật khẩu'), 'Password1!');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText('Check email destination')).toBeInTheDocument();
  });
});
