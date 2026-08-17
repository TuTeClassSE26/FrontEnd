import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  classSettingsService,
  normalizeClassSettingsDetail,
} from '../../../src/features/teaching/class-settings/services/classSettingsService';
import type {
  ClassSettingsDetail,
  UpdateClassSettingsRequest,
} from '../../../src/features/teaching/class-settings/types/class-settings.types';
import { clearAuthTokens } from '../../../src/services/authTokenStorage';
import { server } from '../../mocks/server';

const apiBaseUrl = 'http://localhost:8080';
const classId = 'class-123';

const mockDetail: ClassSettingsDetail = {
  classId,
  className: 'Toán 9A',
  imageUrl: '/uploads/classes/math.jpg',
  subject: {
    subjectId: 'sub-math',
    subjectName: 'Toán',
  },
  gradeLevel: 'Grade9',
  description: 'Lớp Toán nâng cao',
  feeType: 'Monthly',
  feeAmount: 500000,
  status: 'Active',
  settings: {
    requireStudentApproval: true,
    allowStudentLeave: false,
    allowStudentViewGrades: true,
    allowFeedActivity: true,
    sessionDurationMinutes: 90,
  },
};

const updatePayload: UpdateClassSettingsRequest = {
  className: 'Toán 9A nâng cao',
  imageUrl: null,
  gradeLevel: 'Grade9',
  description: 'Lớp luyện thi Toán',
  feeType: 'Monthly',
  feeAmount: 600000,
  status: 'Active',
  settings: {
    requireStudentApproval: true,
    allowStudentLeave: true,
    allowStudentViewGrades: true,
    allowFeedActivity: false,
    sessionDurationMinutes: 120,
  },
};

describe('classSettingsService API Contract', () => {
  beforeEach(clearAuthTokens);

  it('lấy thông tin cài đặt lớp và chuẩn hóa dữ liệu thành công', async () => {
    server.use(
      http.get(`${apiBaseUrl}/api/classes/${classId}/settings`, () =>
        HttpResponse.json(mockDetail),
      ),
    );

    const result = await classSettingsService.getClassSettings(classId);
    expect(result).toEqual(mockDetail);
  });

  it('cập nhật cài đặt lớp bằng PUT thành công', async () => {
    let capturedBody: unknown;
    server.use(
      http.put(`${apiBaseUrl}/api/classes/${classId}/settings`, async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({
          ...mockDetail,
          ...updatePayload,
        });
      }),
    );

    const result = await classSettingsService.updateClassSettings(classId, updatePayload);
    expect(capturedBody).toEqual(updatePayload);
    expect(result.className).toBe('Toán 9A nâng cao');
    expect(result.feeAmount).toBe(600000);
    expect(result.imageUrl).toBeNull();
  });

  it('xóa lớp bằng DELETE thành công (204 No Content)', async () => {
    let deleteCalled = false;
    server.use(
      http.delete(`${apiBaseUrl}/api/classes/${classId}`, () => {
        deleteCalled = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await classSettingsService.deleteClass(classId);
    expect(deleteCalled).toBe(true);
  });

  it('xử lý status 409 Conflict khi tên lớp bị trùng', async () => {
    server.use(
      http.put(`${apiBaseUrl}/api/classes/${classId}/settings`, () =>
        HttpResponse.json(
          {
            status: 409,
            title: 'You already have a class with this name.',
            errors: null,
            traceId: 'trace-409',
          },
          { status: 409 },
        ),
      ),
    );

    await expect(
      classSettingsService.updateClassSettings(classId, updatePayload),
    ).rejects.toMatchObject({
      status: 409,
      message: 'Bạn đã có một lớp khác với tên này.',
      traceId: 'trace-409',
    });
  });

  it('xử lý status 403 Forbidden khi user không sở hữu lớp', async () => {
    server.use(
      http.get(`${apiBaseUrl}/api/classes/${classId}/settings`, () =>
        HttpResponse.json({ status: 403, title: 'Forbidden' }, { status: 403 }),
      ),
    );

    await expect(classSettingsService.getClassSettings(classId)).rejects.toMatchObject({
      status: 403,
      message: 'Bạn không có quyền quản lý cài đặt của lớp học này.',
    });
  });

  it('chặn response thiếu trường bắt buộc', () => {
    expect(() =>
      normalizeClassSettingsDetail({ ...mockDetail, className: undefined }),
    ).toThrow();
  });

  it('dùng default 90 khi response contract cũ chưa có sessionDurationMinutes', () => {
    const result = normalizeClassSettingsDetail({
      ...mockDetail,
      settings: { ...mockDetail.settings, sessionDurationMinutes: undefined },
    });
    expect(result.settings.sessionDurationMinutes).toBe(90);
  });

  it('chặn response có sessionDurationMinutes ngoài phạm vi', () => {
    expect(() => normalizeClassSettingsDetail({
      ...mockDetail,
      settings: { ...mockDetail.settings, sessionDurationMinutes: 10 },
    })).toThrow();
  });
});
