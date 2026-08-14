import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { server } from '../../mocks/server';
import { classInvitationService } from '../../../src/features/teaching/class-settings/services/classInvitationService';
import { ClassSettingsApiError } from '../../../src/features/teaching/class-settings/types/errors';

describe('classInvitationService', () => {
  const classId = 'class-invitation-test-id';
  const invitationId = 'invitation-test-id';

  beforeEach(() => {
    server.resetHandlers();
  });

  it('GET invitations thành công trả về danh sách mã tham gia', async () => {
    server.use(
      http.get(`http://localhost:8080/api/classes/${classId}/invitations`, () => {
        return HttpResponse.json({
          classId,
          className: 'Lớp Toán 9A',
          items: [
            {
              invitationId: 'inv-1',
              classId,
              inviteCode: '12345678',
              inviteToken: 'token1',
              inviteLink: 'http://localhost:8081/join-class?token=token1',
              maxUses: 10,
              usedCount: 3,
              expiresAt: '2026-08-20T03:00:00Z',
              isActive: true,
              createdByUserId: 'user-1',
              createdAt: '2026-08-13T03:00:00Z',
            },
          ],
        });
      }),
    );

    const result = await classInvitationService.getInvitations(classId);
    expect(result.classId).toBe(classId);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].inviteCode).toBe('12345678');
  });

  it('POST createInvitation tạo mã mời mới thành công', async () => {
    let capturedBody: unknown = null;

    server.use(
      http.post(`http://localhost:8080/api/classes/${classId}/invitations`, async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json(
          {
            invitationId: 'inv-new',
            classId,
            inviteCode: '87654321',
            inviteToken: 'token-new',
            inviteLink: 'http://localhost:8081/join-class?token=token-new',
            maxUses: 20,
            usedCount: 0,
            expiresAt: '2026-08-25T03:00:00Z',
            isActive: true,
            createdByUserId: 'user-1',
            createdAt: '2026-08-14T03:00:00Z',
          },
          { status: 201 },
        );
      }),
    );

    const result = await classInvitationService.createInvitation(classId, {
      maxUses: 20,
      expiresAt: '2026-08-25T10:00:00+07:00',
    });

    expect(capturedBody).toEqual({
      maxUses: 20,
      expiresAt: '2026-08-25T10:00:00+07:00',
    });
    expect(result.invitationId).toBe('inv-new');
    expect(result.inviteCode).toBe('87654321');
  });

  it('PUT updateInvitation cập nhật mã mời thành công', async () => {
    let capturedBody: unknown = null;

    server.use(
      http.put(
        `http://localhost:8080/api/classes/${classId}/invitations/${invitationId}`,
        async ({ request }) => {
          capturedBody = await request.json();
          return HttpResponse.json({
            invitationId,
            classId,
            inviteCode: '12345678',
            inviteToken: 'token1',
            inviteLink: 'http://localhost:8081/join-class?token=token1',
            maxUses: 15,
            usedCount: 3,
            expiresAt: '2026-08-20T03:00:00Z',
            isActive: false,
            createdByUserId: 'user-1',
            createdAt: '2026-08-13T03:00:00Z',
          });
        },
      ),
    );

    const result = await classInvitationService.updateInvitation(classId, invitationId, {
      maxUses: 15,
      expiresAt: '2026-08-20T10:00:00+07:00',
      isActive: false,
    });

    expect(capturedBody).toEqual({
      maxUses: 15,
      expiresAt: '2026-08-20T10:00:00+07:00',
      isActive: false,
    });
    expect(result.isActive).toBe(false);
  });

  it('bắt lỗi HTTP 400 validation error (maxUses < usedCount)', async () => {
    server.use(
      http.put(
        `http://localhost:8080/api/classes/${classId}/invitations/${invitationId}`,
        () => {
          return HttpResponse.json(
            {
              status: 400,
              title: "MaxUses cannot be less than the invitation's used count.",
              errors: null,
              traceId: 'trace-400',
            },
            { status: 400 },
          );
        },
      ),
    );

    await expect(
      classInvitationService.updateInvitation(classId, invitationId, {
        maxUses: 2,
        expiresAt: null,
        isActive: true,
      }),
    ).rejects.toThrow(ClassSettingsApiError);
  });
});
