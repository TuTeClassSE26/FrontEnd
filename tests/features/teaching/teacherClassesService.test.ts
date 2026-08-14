import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { teacherClassesService } from '../../../src/features/teaching/teacher-classes/services/teacherClassesService';
import { server } from '../../mocks/server';

const endpoint = 'http://localhost:8080/api/classes/mine';

describe('teacherClassesService', () => {
  it('calls /mine and maps the generated DTO after runtime validation', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json([
      { classId: '55555555-5555-5555-5555-555555555501', className: 'Lớp Toán 9A', studentCount: 30, imageUrl: null, status: 'Active' },
      { classId: '55555555-5555-5555-5555-555555555502', className: 'Web Foundation K12', studentCount: 24, imageUrl: 'https://cdn.example/class.jpg', status: 'Completed' },
    ])));

    await expect(teacherClassesService.getMine()).resolves.toEqual([
      expect.objectContaining({ className: 'Lớp Toán 9A', studentCount: 30, imageUrl: null, status: 'Active', tone: 'amber' }),
      expect.objectContaining({ className: 'Web Foundation K12', imageUrl: 'https://cdn.example/class.jpg', status: 'Completed', tone: 'blue' }),
    ]);
  });

  it('rejects a malformed optional Swagger response instead of exposing it to UI', async () => {
    server.use(http.get(endpoint, () => HttpResponse.json([{ classId: 'id', className: '', studentCount: -1, imageUrl: null }])));
    await expect(teacherClassesService.getMine()).rejects.toThrow('className');
  });

  it('keeps authorization failures available to the feature hook', async () => {
    server.use(http.get(endpoint, () => new HttpResponse(null, { status: 403 })));
    await expect(teacherClassesService.getMine()).rejects.toMatchObject({ response: { status: 403 } });
  });

  it('sends only the supported status query for a filtered class list', async () => {
    let requestedStatus: string | null = null;
    server.use(http.get(endpoint, ({ request }) => {
      requestedStatus = new URL(request.url).searchParams.get('status');
      return HttpResponse.json([{ classId: '55555555-5555-5555-5555-555555555501', className: 'Lớp hoàn thành', studentCount: 0, imageUrl: null, status: 'Completed' }]);
    }));

    await teacherClassesService.getMine('Completed');
    expect(requestedStatus).toBe('Completed');
  });
});
