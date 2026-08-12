import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createClassService,
  normalizeCreateClassOptions,
  normalizeCreatedClass,
} from '../../../src/features/classes/services/createClassService';
import { clearAuthTokens } from '../../../src/services/authTokenStorage';
import { server } from '../../mocks/server';

const apiBaseUrl = 'http://localhost:8080';
const subjectId = '11111111-1111-1111-1111-111111111111';

const optionsResponse = {
  subjects: [{ subjectId, subjectName: 'Toán' }],
  gradeLevels: [
    { value: 'Grade12', label: '12' },
    { value: 'Other', label: 'Khác' },
  ],
};

const createdResponse = {
  classId: '22222222-2222-2222-2222-222222222222',
  className: 'Toán 12A1',
  imageUrl: null,
  subject: { subjectId, subjectName: 'Toán' },
  gradeLevel: '12',
  description: null,
  status: 'Active',
  settings: {
    requireStudentApproval: true,
    allowStudentLeave: false,
    allowStudentViewGrades: true,
    allowFeedActivity: false,
  },
  createdAt: '2026-08-12T07:00:00.000Z',
};

describe('createClassService contract', () => {
  beforeEach(clearAuthTokens);

  it('tải options và chỉ đổi nhãn grade số để hiển thị', async () => {
    server.use(http.get(`${apiBaseUrl}/api/classes/create-options`, () => HttpResponse.json(optionsResponse)));

    await expect(createClassService.getOptions()).resolves.toEqual({
      subjects: optionsResponse.subjects,
      gradeLevels: [
        { value: 'Grade12', label: '12', displayLabel: 'Lớp 12' },
        { value: 'Other', label: 'Khác', displayLabel: 'Khác' },
      ],
    });
  });

  it.each([
    [{ gradeLevels: optionsResponse.gradeLevels }, 'danh mục'],
    [{ subjects: [{ subjectName: 'Toán' }], gradeLevels: optionsResponse.gradeLevels }, 'subjectId'],
  ])('chặn response options thiếu field bắt buộc: %j', (response, field) => {
    expect(() => normalizeCreateClassOptions(response)).toThrow(field);
  });

  it('upload multipart bằng field file và không gửi JSON Content-Type', async () => {
    let receivedFile: FormDataEntryValue | null = null;
    let contentType = '';
    server.use(http.post(`${apiBaseUrl}/api/classes/images`, async ({ request }) => {
      contentType = request.headers.get('content-type') ?? '';
      receivedFile = (await request.formData()).get('file');
      return HttpResponse.json({ imageUrl: '/uploads/classes/class.webp' });
    }));

    const file = new File(['image'], 'class.webp', { type: 'image/webp' });
    await expect(createClassService.uploadImage(file)).resolves.toBe('/uploads/classes/class.webp');
    expect(receivedFile).not.toBeNull();
    expect((receivedFile as unknown as { type: string }).type).toBe('image/webp');
    expect(contentType).toContain('multipart/form-data');
    expect(contentType).not.toBe('application/json');
  });

  it('gửi đúng payload create, giữ Grade12 ở request và nhận 12 ở response', async () => {
    let requestBody: unknown;
    server.use(http.post(`${apiBaseUrl}/api/classes`, async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json(createdResponse, { status: 201 });
    }));

    await expect(createClassService.create({
      className: 'Toán 12A1',
      imageUrl: null,
      subjectId,
      gradeLevel: 'Grade12',
      description: null,
      settings: createdResponse.settings,
    })).resolves.toEqual(createdResponse);

    expect(requestBody).toEqual({
      className: 'Toán 12A1',
      imageUrl: null,
      subjectId,
      gradeLevel: 'Grade12',
      description: null,
      settings: createdResponse.settings,
    });
    expect(requestBody).not.toHaveProperty('teacherId');
    expect(requestBody).not.toHaveProperty('feeType');
    expect(requestBody).not.toHaveProperty('status');
  });

  it('chặn create response thiếu nullable field hoặc field bắt buộc', () => {
    expect(() => normalizeCreatedClass({ ...createdResponse, imageUrl: undefined })).toThrow('imageUrl');
    expect(() => normalizeCreatedClass({ ...createdResponse, settings: undefined })).toThrow('cài đặt');
  });

  it.each([400, 401, 403, 404, 409, 500])('giữ HTTP status %s và đọc custom error an toàn', async (status) => {
    server.use(http.post(`${apiBaseUrl}/api/classes`, () => HttpResponse.json({
      status,
      title: 'Không thể tạo lớp',
      errors: { ClassName: ['Tên lớp không hợp lệ.'] },
      traceId: 'trace-from-json',
    }, { status })));

    const promise = createClassService.create({
      className: 'Toán 12A1',
      imageUrl: null,
      subjectId,
      gradeLevel: 'Grade12',
      description: null,
      settings: createdResponse.settings,
    });
    await expect(promise).rejects.toMatchObject({
      status,
      message: 'Không thể tạo lớp',
      traceId: 'trace-from-json',
      fieldErrors: { ClassName: ['Tên lớp không hợp lệ.'] },
    });
  });

  it('xử lý body rỗng và dùng X-Trace-Id theo best effort', async () => {
    server.use(http.get(`${apiBaseUrl}/api/classes/create-options`, () => new HttpResponse(null, {
      status: 403,
      headers: { 'X-Trace-Id': 'trace-from-header' },
    })));
    await expect(createClassService.getOptions()).rejects.toMatchObject({
      status: 403,
      traceId: 'trace-from-header',
    });
  });

  it('gửi request tạo mã mời đúng contract và chuẩn hóa response', async () => {
    let invitationRequestBody: unknown;
    const invitationResponse = {
      invitationId: 'inv-123',
      classId: 'class-456',
      inviteCode: '12345678',
      inviteToken: 'U0VjdXJlVG9rZW4',
      inviteLink: 'http://localhost:8081/join-class?token=U0VjdXJlVG9rZW4',
      maxUses: 10,
      usedCount: 0,
      expiresAt: '2026-09-12T04:59:34.800Z',
      isActive: true,
      createdByUserId: 'user-789',
      createdAt: '2026-08-12T04:59:34.800Z',
    };

    server.use(http.post(`${apiBaseUrl}/api/classes/class-456/invitations`, async ({ request }) => {
      invitationRequestBody = await request.json();
      return HttpResponse.json(invitationResponse, { status: 201 });
    }));

    const result = await createClassService.createInvitation('class-456', {
      maxUses: 10,
      expiresAt: '2026-09-12T04:59:34.800Z',
    });

    expect(result).toEqual(invitationResponse);
    expect(invitationRequestBody).toEqual({
      maxUses: 10,
      expiresAt: '2026-09-12T04:59:34.800Z',
    });
  });
});
