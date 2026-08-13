import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import {
  normalizeActiveInvitation,
  teacherClassInvitationService,
} from '../../../src/features/teaching/teacher-overview/services/teacherClassInvitationService';

const classId = '55555555-5555-5555-5555-555555555501';

describe('normalizeActiveInvitation', () => {
  it('loads invitations from the selected class endpoint', async () => {
    server.use(http.get(`http://localhost:8080/api/classes/${classId}/invitations`, () => HttpResponse.json({
      classId,
      className: 'Toán 9A',
      items: [{ invitationId: 'active', classId, inviteCode: '12345678', inviteLink: 'https://be.example/active', isActive: true, expiresAt: null, createdAt: '2026-08-13T00:00:00.000Z' }],
    })));

    await expect(teacherClassInvitationService.getActive(classId)).resolves.toMatchObject({
      inviteCode: '12345678',
      inviteLink: 'https://be.example/active',
    });
  });

  it('selects the first active, unexpired invitation returned by Backend', () => {
    expect(normalizeActiveInvitation(classId, {
      classId,
      className: 'Toán 9A',
      items: [
        { invitationId: 'expired', classId, inviteCode: 'expired', inviteLink: 'https://be.example/expired', isActive: true, expiresAt: '2020-01-01T00:00:00.000Z', createdAt: '2020-01-01T00:00:00.000Z' },
        { invitationId: 'inactive', classId, inviteCode: 'inactive', inviteLink: 'https://be.example/inactive', isActive: false, expiresAt: null, createdAt: '2026-08-12T00:00:00.000Z' },
        { invitationId: 'active', classId, inviteCode: '12345678', inviteLink: 'https://be.example/active', isActive: true, expiresAt: null, createdAt: '2026-08-13T00:00:00.000Z' },
      ],
    })).toMatchObject({ inviteCode: '12345678', inviteLink: 'https://be.example/active' });
  });

  it('returns null when the class has no active invitation', () => {
    expect(normalizeActiveInvitation(classId, { classId, className: 'Toán 9A', items: [] })).toBeNull();
  });

  it('rejects a response for a different class', () => {
    expect(() => normalizeActiveInvitation(classId, { classId: 'other', className: 'Khác', items: [] }))
      .toThrow('không khớp');
  });
});
