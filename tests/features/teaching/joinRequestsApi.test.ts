import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  joinRequestsService,
  normalizeApproveResponse,
  normalizeJoinRequestsList,
  normalizeRejectResponse,
} from '../../../src/features/teaching/class-approvals/services/joinRequestsService';
import { clearAuthTokens } from '../../../src/services/authTokenStorage';
import { server } from '../../mocks/server';

const apiBaseUrl = 'http://localhost:8080';
const classId = 'class-123';
const studentId = 'student-456';

const listResponse = {
  classId,
  className: 'Toán 9A',
  items: [
    {
      studentId,
      fullName: 'Nguyen Minh Anh',
      email: 'student@test.com',
      avatarUrl: null,
      requestedAt: '2026-08-13T03:00:00Z',
    },
  ],
  page: 1,
  pageSize: 20,
  totalCount: 1,
};

const approveResponse = {
  classId,
  studentId,
  classStudentId: 'cs-789',
  enrollmentStatus: 'Active',
  joinedAt: '2026-08-13T03:00:00Z',
  updatedAt: '2026-08-13T04:00:00Z',
};

const rejectResponse = {
  classId,
  studentId,
  classStudentId: 'cs-789',
  enrollmentStatus: 'Rejected',
  joinedAt: '2026-08-13T03:00:00Z',
  updatedAt: '2026-08-13T04:00:00Z',
};

describe('joinRequestsService API Contract', () => {
  beforeEach(clearAuthTokens);

  it('lấy danh sách yêu cầu tham gia và chuẩn hóa dữ liệu', async () => {
    server.use(
      http.get(`${apiBaseUrl}/api/classes/${classId}/join-requests`, () =>
        HttpResponse.json(listResponse),
      ),
    );

    const result = await joinRequestsService.getJoinRequests({ classId });
    expect(result).toEqual({
      classId,
      className: 'Toán 9A',
      items: [
        {
          studentId,
          fullName: 'Nguyen Minh Anh',
          email: 'student@test.com',
          avatarUrl: null,
          requestedAt: '2026-08-13T03:00:00Z',
          initials: 'NA',
          status: 'Pending',
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    });
  });

  it('phê duyệt yêu cầu thành công', async () => {
    server.use(
      http.post(`${apiBaseUrl}/api/classes/${classId}/join-requests/${studentId}/approve`, () =>
        HttpResponse.json(approveResponse),
      ),
    );

    const result = await joinRequestsService.approveJoinRequest(classId, studentId);
    expect(result).toEqual(approveResponse);
  });

  it('từ chối yêu cầu thành công', async () => {
    server.use(
      http.post(`${apiBaseUrl}/api/classes/${classId}/join-requests/${studentId}/reject`, () =>
        HttpResponse.json(rejectResponse),
      ),
    );

    const result = await joinRequestsService.rejectJoinRequest(classId, studentId);
    expect(result).toEqual(rejectResponse);
  });

  it('chặn response danh sách thiếu field bắt buộc', () => {
    expect(() => normalizeJoinRequestsList({ ...listResponse, items: undefined as unknown as [] })).toThrow();
  });

  it('xử lý status 409 Conflict khi yêu cầu không còn Pending', async () => {
    server.use(
      http.post(`${apiBaseUrl}/api/classes/${classId}/join-requests/${studentId}/approve`, () =>
        HttpResponse.json(
          {
            status: 409,
            title: 'Only pending join requests can be approved or rejected.',
            errors: null,
            traceId: 'trace-409',
          },
          { status: 409 },
        ),
      ),
    );

    await expect(
      joinRequestsService.approveJoinRequest(classId, studentId),
    ).rejects.toMatchObject({
      status: 409,
      message: 'Yêu cầu này không còn ở trạng thái chờ duyệt.',
      traceId: 'trace-409',
    });
  });

  it('xử lý status 403 Forbidden khi user không sở hữu lớp', async () => {
    server.use(
      http.get(`${apiBaseUrl}/api/classes/${classId}/join-requests`, () =>
        HttpResponse.json({ status: 403, title: 'Forbidden' }, { status: 403 }),
      ),
    );

    await expect(joinRequestsService.getJoinRequests({ classId })).rejects.toMatchObject({
      status: 403,
      message: 'Bạn không có quyền quản lý yêu cầu tham gia của lớp học này.',
    });
  });
});
