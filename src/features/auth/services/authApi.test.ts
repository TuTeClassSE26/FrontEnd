import { beforeEach, describe, expect, it } from 'vitest';
import { getCurrentSession, login, logout } from './authApi';

describe('mock auth adapter', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('creates and clears a mock session for valid credentials', async () => {
    const user = await login({ email: 'teacher@example.com', password: 'Password1!' });
    expect(user.role).toBe('teacher');
    expect((await getCurrentSession())?.email).toBe('teacher@example.com');

    await logout();
    await expect(getCurrentSession()).resolves.toBeNull();
  });

  it('rejects invalid credentials without creating a session', async () => {
    await expect(login({ email: 'teacher@example.com', password: 'wrong' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    await expect(getCurrentSession()).resolves.toBeNull();
  });
});
