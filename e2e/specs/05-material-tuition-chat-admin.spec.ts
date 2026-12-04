import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { expect, test } from '@playwright/test';
import { RUN_ID, accounts, apiAs, loginUi, resetSession, uniqueEmail, waitForMail } from '../support/helpers';

test.describe('Document Management', () => {
  test('[TCMS-DOC-01] Giáo viên tải tài liệu PDF lên kho và thấy trong danh sách', async ({ page }) => {
    const name = `e2e-${RUN_ID}.pdf`;
    const file = path.join(os.tmpdir(), name);
    fs.writeFileSync(file, '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

    await loginUi(page, accounts.teacher);
    await page.goto('/teacher/materials');
    await page.getByRole('button', { name: 'Thêm tài liệu' }).click();
    const modal = page.locator('.ant-modal:visible');
    await modal.locator('input[type="file"]').first().setInputFiles(file);
    // Chọn file là tải lên ngay, không cần bấm xác nhận
    await expect(page.getByRole('heading', { name, level: 5 })).toBeVisible({ timeout: 20_000 });
  });

  test('[TCMS-DOC-03] Giáo viên mở xem tài liệu đã tải', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await page.goto('/teacher/materials');
    const first = page.getByRole('button', { name: /^Xem .+\.pdf$/ }).first();
    await first.click();
    await expect(page.locator('.ant-modal:visible, [role="dialog"]').first()).toBeVisible();
  });
});

test.describe('Tuition Management', () => {
  test('[TCMS-TUITION-02] Giáo viên ghi nhận thu tiền mặt, hoá đơn chuyển sang đã thanh toán', async ({ page }) => {
    const api = await apiAs(accounts.teacher);
    const invoices = await (await api.get('/api/tuition?classId=55555555-5555-5555-5555-555555555501')).json();
    const target = invoices.find((i: { status: string; studentName: string }) => i.status === 'Unpaid' && i.studentName === 'Phương Linh')
      ?? invoices.find((i: { status: string }) => i.status === 'Unpaid');
    test.skip(!target, 'không còn hoá đơn Unpaid; reset stack test');

    await loginUi(page, accounts.teacher);
    await page.goto('/teacher/tuition?classId=55555555-5555-5555-5555-555555555501');
    // Hoá đơn Unpaid (tháng trước) nằm sau các hoá đơn tạm tính, có thể ở trang 2
    const row = page.locator('tr').filter({ hasText: target.studentName }).filter({ has: page.getByRole('button', { name: /Thu tiền mặt/ }) }).first();
    for (let i = 0; i < 5 && !(await row.isVisible().catch(() => false)); i++) {
      await page.getByRole('listitem', { name: 'Next Page' }).click();
    }
    await row.getByRole('button', { name: /Thu tiền mặt/ }).click();
    await page.getByRole('button', { name: 'Đã thu' }).click();

    await expect.poll(async () => {
      const list = await (await api.get('/api/tuition?classId=55555555-5555-5555-5555-555555555501')).json();
      return list.find((i: { invoiceId: string }) => i.invoiceId === target.invoiceId)?.status;
    }).toBe('Paid');
    await api.dispose();
  });

  test('[TCMS-TUITION-01] Học sinh xem học phí của mình', async ({ page }) => {
    await loginUi(page, accounts.student1);
    await page.goto('/student/classes?classId=55555555-5555-5555-5555-555555555501');
    await page.getByRole('button', { name: 'Xem học phí' }).click();
    await expect(page.getByText(/1\.200\.000|3\.600\.000/).first()).toBeVisible();
  });
});

test.describe('Communication', () => {
  test('[TCMS-COMM-02] Giáo viên gửi tin nhắn lớp, học sinh nhận được', async ({ page }) => {
    const text = `Xin chào lớp, tin nhắn E2E ${RUN_ID}`;
    await loginUi(page, accounts.teacher);
    await page.goto('/teacher/chat?classId=55555555-5555-5555-5555-555555555503');
    await page.getByRole('button', { name: /^CL Cả lớp/ }).click();
    await expect(page.getByText(/thành viên/).first()).toBeVisible();
    await page.getByRole('textbox', { name: 'Nhập tin nhắn' }).fill(text);
    const sent = page.waitForResponse((r) => r.request().method() === 'POST' && /\/conversations\/[^/]+\/messages$/.test(r.url()));
    await page.getByRole('button', { name: 'Gửi' }).click();
    expect((await sent).status()).toBe(201);
    await expect(page.getByText(text).first()).toBeVisible();

    await resetSession(page);
    await loginUi(page, 'student19@tuteclass.local');
    await page.goto('/student/chat?classId=55555555-5555-5555-5555-555555555503');
    await page.getByRole('button', { name: /^CL Cả lớp/ }).click();
    await expect(page.getByText(text).first()).toBeVisible();
  });
});

test.describe('System Administration', () => {
  test('[TCMS-ADMIN-03] Admin khoá tài khoản, người dùng bị chặn đăng nhập; mở khoá lại đăng nhập được', async ({ page }) => {
    // Tiền điều kiện: tài khoản học sinh mới đã xác minh email (tạo qua API)
    const email = uniqueEmail('ban');
    const anon = await (await import('@playwright/test')).request.newContext({ baseURL: process.env.E2E_API_URL ?? 'http://localhost:18080' });
    expect((await anon.post('/api/auth/register', { data: { fullName: 'E2E Bị Khoá', email, password: 'Test@12345', role: 'Student' } })).status()).toBe(201);
    const token = (await waitForMail(email)).match(/verify-email\?token=([^\s"'<>&]+)/)![1];
    expect((await anon.post('/api/auth/verify-email', { data: { token: decodeURIComponent(token) } })).status()).toBe(204);

    await loginUi(page, accounts.admin);
    await page.goto('/admin/users');
    await page.getByRole('textbox', { name: 'Tìm theo tên hoặc email...' }).fill(email);
    const row = page.getByRole('row', { name: new RegExp(email.replace(/[.]/g, '\\.')) });
    await row.getByRole('button', { name: 'Khoá' }).click();
    await page.getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.getByText('Đã khoá tài khoản.')).toBeVisible();
    await expect(row.getByRole('button', { name: 'Mở khoá' })).toBeVisible();

    expect((await anon.post('/api/auth/login', { data: { email, password: 'Test@12345' } })).status()).toBe(401);

    await row.getByRole('button', { name: /Mở khoá/ }).click();
    await page.getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.getByText('Đã mở khoá tài khoản.')).toBeVisible();
    await expect.poll(async () => (await anon.post('/api/auth/login', { data: { email, password: 'Test@12345' } })).status()).toBe(200);
    await anon.dispose();
  });

  test('[TCMS-ADMIN-01] Giáo viên không vào được trang quản trị', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'Quản lý người dùng' })).toHaveCount(0);
  });
});
