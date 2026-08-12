import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { teacherStudentListService } from '../../../src/features/teaching/teacher-students/services/teacherStudentListService';
import { TeacherStudentListApiError } from '../../../src/features/teaching/teacher-students/types/errors';
import { server } from '../../mocks/server';

const classId = '55555555-5555-5555-5555-555555555501';

function response() {
  return {
    classId,
    className: 'Lớp Toán 9A',
    summary: { totalStudents: 2, activeCount: 1, inactiveCount: 1, avgAttendance: { available: false }, avgScore: { available: false } },
    items: [{
      studentId: '22222222-2222-2222-2222-222222222202', fullName: 'Nguyễn Minh Anh', email: 'student@example.com', avatarUrl: null,
      enrollmentStatus: 'Active', joinedAt: '2026-08-01T00:00:00Z',
      metrics: { attendance: { available: false }, score: { available: false }, homework: { available: false }, fee: { available: false }, insight: { available: false } },
    }], page: 1, pageSize: 20, totalCount: 2,
  };
}

describe('teacherStudentListService', () => {
  it('gọi đúng endpoint/query và map DTO Backend', async () => {
    server.use(http.get(`http://localhost:8080/api/classes/${classId}/students`, ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get('q')).toBe('Anh');
      expect(url.searchParams.get('status')).toBe('Active');
      expect(url.searchParams.get('page')).toBe('1');
      expect(url.searchParams.get('pageSize')).toBe('20');
      return HttpResponse.json(response());
    }));

    await expect(teacherStudentListService.getStudents({ classId, q: 'Anh', status: 'Active', page: 1, pageSize: 20 }))
      .resolves.toMatchObject({ className: 'Lớp Toán 9A', totalCount: 2, items: [{ initials: 'MA', enrollmentLabel: 'Đang học' }] });
  });

  it('từ chối metric không còn là stub unavailable', async () => {
    const invalid = response();
    invalid.items[0].metrics.attendance = { available: true };
    server.use(http.get(`http://localhost:8080/api/classes/${classId}/students`, () => HttpResponse.json(invalid)));
    await expect(teacherStudentListService.getStudents({ classId, page: 1, pageSize: 20 }))
      .rejects.toBeInstanceOf(TeacherStudentListApiError);
  });

  it('map 403 thành lỗi truy cập rõ ràng', async () => {
    server.use(http.get(`http://localhost:8080/api/classes/${classId}/students`, () => new HttpResponse(null, { status: 403 })));
    await expect(teacherStudentListService.getStudents({ classId, page: 1, pageSize: 20 }))
      .rejects.toMatchObject({ status: 403 });
  });
});
