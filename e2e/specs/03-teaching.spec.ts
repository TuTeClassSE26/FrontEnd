import { expect, test } from '@playwright/test';
import { RUN_ID, accounts, apiAs, loginUi } from '../support/helpers';

/**
 * System test - Teaching Management: giáo viên xếp lịch trên lịch tuần, học sinh thấy lịch.
 * Lớp được tạo qua API (tiền điều kiện) để kịch bản không phụ thuộc test khác.
 */
test.describe.serial('Teaching Management - xếp lịch', () => {
  let classId = '';
  const className = `E2E Lịch ${RUN_ID}`;

  test.beforeAll(async () => {
    const api = await apiAs(accounts.teacher);
    const res = await api.post('/api/classes', {
      data: { className, subjectId: '33333333-3333-3333-3333-333333333301', gradeLevel: 'Grade9', settings: { requireStudentApproval: false } },
    });
    expect(res.status()).toBe(201);
    classId = (await res.json()).classId;
    const inv = await (await api.post(`/api/classes/${classId}/invitations`, { data: { maxUses: 5 } })).json();
    await api.dispose();
    const student = await apiAs('student18@tuteclass.local');
    expect((await student.post('/api/classes/join', { data: { invitation: inv.inviteCode } })).status()).toBe(201);
    await student.dispose();
  });

  test('[TCMS-TEACHING-01] Giáo viên chọn ô trống tuần sau và tạo buổi học', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await page.goto(`/classes/${classId}/schedules`);
    await page.getByRole('button', { name: 'Khoảng thời gian sau' }).click();
    await page.getByRole('button', { name: /Cài đặt lịch/ }).click();
    await page.getByRole('button', { name: 'Thêm lịch ngày Thứ 2 lúc 20:00' }).click();

    const panel = page.getByRole('complementary', { name: 'Panel Cài đặt lịch' });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('textbox', { name: '--:--' }).first()).toHaveValue('20:00');
    await panel.getByRole('textbox', { name: 'Địa chỉ / phòng học' }).fill('Phòng E2E');
    await panel.getByRole('button', { name: 'Tạo' }).click();

    // Buổi học mới hiển thị đúng giờ Việt Nam trên lịch tuần
    await expect(page.getByRole('button', { name: new RegExp(`${className}.*20:00 - 21:30.*Phòng E2E`) })).toBeVisible();

    // Kiểm chứng phía BE: lưu UTC 13:00
    const api = await apiAs(accounts.teacher);
    const from = new Date(Date.now()).toISOString();
    const to = new Date(Date.now() + 15 * 86400_000).toISOString();
    const cal = await (await api.get(`/api/schedules/calendar?startDate=${from}&endDate=${to}&classId=${classId}`)).json();
    const mine = cal.sessions.filter((s: { classId: string }) => s.classId === classId);
    expect(mine).toHaveLength(1);
    expect(new Date(mine[0].startDateTime).getUTCHours()).toBe(13);
    await api.dispose();
  });

  test('[TCMS-TEACHING-03] Học sinh của lớp thấy buổi học trong lịch của mình', async ({ page }) => {
    await loginUi(page, 'student18@tuteclass.local');
    await page.goto(`/student/schedules?classId=${classId}`);
    await page.getByRole('button', { name: /Khoảng thời gian sau|Tuần sau|right/ }).first().click();
    await expect(page.getByText(className).first()).toBeVisible();
    await expect(page.getByText(/20:00/).first()).toBeVisible();
  });
});
