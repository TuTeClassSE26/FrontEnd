import { expect, test } from '@playwright/test';
import { pickSelect } from '../support/antd';
import { RUN_ID, accounts, apiAs, loginUi, resetSession } from '../support/helpers';

/**
 * System test - Class Management: luồng đầu cuối giữa 2 vai trò.
 * Giáo viên tạo lớp (cần duyệt) → học sinh nhập mã mời → giáo viên duyệt → học sinh thấy lớp.
 */
test.describe('Class Management - kiểm tra nhập liệu', () => {
  test('[TCMS-CLASS-01] Tạo lớp bỏ trống tên không qua được bước 1', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await page.goto('/classes/new');
    await page.getByRole('button', { name: 'Tiếp tục' }).click();
    await expect(page.getByText(/Vui lòng|bắt buộc|không được để trống/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Thông tin cơ bản' })).toBeVisible();
  });

});

test.describe.serial('Class Management - tạo lớp, mời, duyệt', () => {
  const className = `E2E Lớp ${RUN_ID}`;
  let inviteCode = '';

  test('[TCMS-CLASS-01] Giáo viên tạo lớp 2 bước và nhận mã mời', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await page.goto('/classes/new');
    await page.getByRole('textbox', { name: 'Tên lớp' }).fill(className);
    await pickSelect(page, 'Môn học', 'Đại số');
    await pickSelect(page, 'Khối lớp', 'Lớp 9');
    await page.getByRole('textbox', { name: 'Mô tả lớp' }).fill('Lớp tạo bởi system test');
    await page.getByRole('button', { name: 'Tiếp tục' }).click();
    await page.getByRole('switch', { name: 'Yêu cầu phê duyệt học sinh' }).click();
    await page.getByRole('button', { name: 'Tạo lớp học' }).click();

    await expect(page.getByRole('heading', { name: 'Tạo lớp thành công!' })).toBeVisible();
    const region = page.getByRole('region', { name: 'Tạo lớp thành công!' });
    await expect(region.getByText(className)).toBeVisible();
    inviteCode = (await region.locator('strong').filter({ hasText: /^\d{6,}$/ }).first().innerText()).trim();
    expect(inviteCode).toMatch(/^\d{6,}$/);
  });

  test('[TCMS-CLASS-15] Học sinh nhập mã mời và gửi yêu cầu tham gia', async ({ page }) => {
    test.skip(!inviteCode, 'cần mã mời từ bước trước');
    await loginUi(page, 'student17@tuteclass.local');
    await page.getByRole('button', { name: 'Tham gia lớp' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox', { name: 'Mã hoặc đường dẫn mời' }).fill(inviteCode);
    await dialog.getByRole('button', { name: /Kiểm tra lớp/ }).click();
    await expect(dialog.getByText(className)).toBeVisible();
    await dialog.getByRole('button', { name: /Gửi yêu cầu|Tham gia|Xác nhận/ }).last().click();
    await expect(page.getByText(/chờ (giáo viên )?duyệt|đã gửi yêu cầu/i).first()).toBeVisible();
  });

  test('[TCMS-CLASS-11] Giáo viên duyệt yêu cầu và học sinh trở thành thành viên', async ({ page }) => {
    test.skip(!inviteCode, 'cần mã mời từ bước trước');
    const api = await apiAs(accounts.teacher);
    const classes = await (await api.get('/api/classes/mine')).json();
    const cls = classes.find((c: { className: string }) => c.className === className);
    expect(cls, 'lớp vừa tạo phải có trong danh sách').toBeTruthy();

    await loginUi(page, accounts.teacher);
    await page.goto(`/classes/${cls.classId}/approval-requests`);
    const row = page.getByRole('row', { name: /student17@tuteclass\.local/ });
    await expect(row.getByText('Chờ duyệt')).toBeVisible();
    await row.getByRole('button', { name: /Duyệt/ }).click();
    const confirm = page.locator('.ant-modal-confirm, .ant-popconfirm').getByRole('button', { name: /Duyệt|Đồng ý|OK|Xác nhận/ });
    if (await confirm.first().isVisible().catch(() => false)) await confirm.first().click();
    await expect(row.getByText(/Đã duyệt|Đã tham gia/)).toBeVisible();

    // kiểm chứng qua API: học sinh đã nằm trong danh sách thành viên
    const members = await (await api.get(`/api/classes/${cls.classId}/members`)).json();
    expect(members.students.map((m: { fullName: string }) => m.fullName)).toHaveLength(1);
    await api.dispose();

    await resetSession(page);
    await loginUi(page, 'student17@tuteclass.local');
    await page.getByRole('button', { name: 'Mở danh sách lớp' }).click();
    await expect(page.getByText(className).first()).toBeVisible();
  });
});
