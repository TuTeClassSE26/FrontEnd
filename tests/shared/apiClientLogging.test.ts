import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '../mocks/server';

const loggerMocks = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  debug: vi.fn(),
}));

vi.mock('../../src/shared/services/logger', () => ({
  createOperationId: () => 'op-api-test',
  safeRequestPath: (value?: string) => value?.split(/[?#]/, 1)[0] ?? '(unknown)',
  createLogger: () => loggerMocks,
}));

import { apiClient } from '../../src/shared/services/apiClient';

describe('API lifecycle logging', () => {
  beforeEach(() => Object.values(loggerMocks).forEach((mock) => mock.mockClear()));

  it('logs method, query-free path, status and duration without request data', async () => {
    server.use(http.get('http://localhost:8080/api/log-test', () => HttpResponse.json({ ok: true })));
    await apiClient.get('/api/log-test?verificationToken=must-not-appear');

    expect(loggerMocks.info).toHaveBeenCalledWith('request.started', {
      method: 'GET',
      path: '/api/log-test',
    }, 'op-api-test');
    expect(loggerMocks.info).toHaveBeenCalledWith('request.succeeded', {
      method: 'GET',
      path: '/api/log-test',
      status: 200,
      durationMs: expect.any(Number),
    }, 'op-api-test');
    expect(JSON.stringify(loggerMocks.info.mock.calls)).not.toContain('must-not-appear');
  });
});
