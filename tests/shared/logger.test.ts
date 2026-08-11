import { describe, expect, it, vi } from 'vitest';
import { createLogger, sanitizeLogData } from '../../src/shared/services/logger';

describe('development logger safety', () => {
  it('redacts credentials, masks email and omits full name recursively', () => {
    const sanitized = sanitizeLogData({
      email: 'Minh.An@Example.com',
      fullName: 'Nguyễn Minh An',
      password: 'Password1!',
      otpDigits: ['1', '2', '3', '4', '5', '6'],
      nested: {
        accessToken: 'access-secret',
        refresh_token: 'refresh-secret',
        authorization: 'Bearer secret',
        googleIdToken: 'google-secret',
        verificationToken: 'verify-secret',
      },
    });

    expect(sanitized).toEqual({
      email: 'mi*****@example.com',
      fullName: '[omitted]',
      password: '[redacted]',
      otpDigits: '[redacted]',
      nested: {
        accessToken: '[redacted]',
        refresh_token: '[redacted]',
        authorization: '[redacted]',
        googleIdToken: '[redacted]',
        verificationToken: '[redacted]',
      },
    });
    expect(JSON.stringify(sanitized)).not.toContain('Password1!');
    expect(JSON.stringify(sanitized)).not.toContain('access-secret');
    expect(JSON.stringify(sanitized)).not.toContain('123456');
  });

  it('is a no-op when disabled, as in test and production', () => {
    const sink = vi.fn();
    const logger = createLogger('Auth', { enabled: false, sink });
    const operationId = logger.info('login.submitted', { password: 'secret' }, 'op-fixed');
    expect(operationId).toBe('op-fixed');
    expect(sink).not.toHaveBeenCalled();
  });

  it('emits the required envelope and sanitized metadata when enabled', () => {
    const sink = vi.fn();
    const logger = createLogger('Auth', { enabled: true, sink });
    logger.info('login.submitted', { email: 'an@example.com', password: 'secret' }, 'op-fixed');
    expect(sink).toHaveBeenCalledWith(expect.objectContaining({
      level: 'info',
      scope: 'Auth',
      event: 'login.submitted',
      operationId: 'op-fixed',
      timestamp: expect.any(String),
      data: { email: 'an***@example.com', password: '[redacted]' },
    }));
  });
});
