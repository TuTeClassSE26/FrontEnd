import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { getApiHealth } from '../../src/features/health/services/healthService';
import { server } from '../mocks/server';

describe('Backend health contract', () => {
  it('gọi đúng /api/Health/ping', async () => {
    server.use(http.get('http://localhost:8080/api/Health/ping', () => HttpResponse.json({
      message: 'API is healthy',
      timestampUtc: '2026-08-11T00:00:00Z',
    })));

    await expect(getApiHealth()).resolves.toEqual({
      message: 'API is healthy',
      timestampUtc: '2026-08-11T00:00:00Z',
    });
  });
});
