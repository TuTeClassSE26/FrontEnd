import { expect, test } from '@playwright/test';
import { accounts, loginUi, uniqueEmail, waitForMail } from '../support/helpers';

/**
 * System test - Account Management.
 * Mã TC đặt trong tiêu đề "[TCMS-...]" để script báo cáo gom theo chức năng.
 */
test.describe('Account Management', () => {
  test('[TCMS-ACCOUNT-02] Giáo viên đăng nhập đúng thông tin vào trang tổng quan lớp', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await expect(page).toHaveURL(/\/classes/);
    await expect(page.getByRole('button', { name: /Tài khoản Nguyễn Lan/ })).toBeVisible();
  });

  test('[TCMS-ACCOUNT-02] Đăng nhập sai mật khẩu hiển thị lỗi và ở lại trang đăng nhập', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Nhập email của bạn').fill(accounts.teacher);
    await page.getByPlaceholder('Nhập mật khẩu').fill('SaiMatKhau@1');
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText(/không đúng|không hợp lệ|Invalid email or password/i).first()).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('[TCMS-ACCOUNT-02] Đăng nhập bỏ trống email hiển thị lỗi bắt buộc', async ({ page }) => {
    await page.goto('/login');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('.ant-form-item-explain-error').first()).toBeVisible();
  });

  /**
   * Lỗi phát hiện (có cả trên tuteclass.site): khách mở /register bị chuyển về /login vì
   * RealtimeProvider luôn gọi GET /api/users/me → 401 → interceptor redirect. Test này sẽ fail tới khi sửa.
   */
  test('[TCMS-ACCOUNT-01] Khách mở trực tiếp trang đăng ký không bị chuyển về đăng nhập', async ({ page }) => {
    await page.goto('/register');
    await page.waitForTimeout(2000);
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: 'Đăng ký tài khoản' })).toBeVisible();
  });

  test('[TCMS-ACCOUNT-01] Đăng ký học sinh, xác minh email qua link rồi đăng nhập được', async ({ page }) => {
    const email = uniqueEmail('reg');
    // Vào từ trang đăng nhập (điều hướng phía client) để tránh lỗi redirect khi mở URL trực tiếp
    await page.goto('/login');
    await page.getByRole('link', { name: 'Đăng ký ngay' }).click();
    await expect(page.getByRole('heading', { name: 'Đăng ký tài khoản' })).toBeVisible();
    await page.getByRole('radio', { name: /Học sinh/ }).click();
    await page.getByPlaceholder('Nhập họ và tên đầy đủ').fill('E2E Học Sinh');
    await page.getByPlaceholder('Nhập email của bạn').fill(email);
    await page.getByPlaceholder('Nhập mật khẩu').fill('Test@12345');
    await page.getByPlaceholder('Nhập lại mật khẩu').fill('Test@12345');
    await page.getByRole('checkbox').check();
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/register\/check-email/, { timeout: 20_000 });

    const mail = await waitForMail(email);
    const link = mail.match(/https?:\/\/[^\s"'<>]*\/verify-email\?token=[^\s"'<>]+/)?.[0]?.replace(/&amp;/g, '&');
    expect(link, 'thư xác minh phải có link').toBeTruthy();
    const url = new URL(link!);
    await page.goto(url.pathname + url.search);
    await expect(page.getByText(/xác minh.*thành công|đã được xác minh/i).first()).toBeVisible({ timeout: 20_000 });

    await loginUi(page, email, 'Test@12345');
    await expect(page).toHaveURL(/\/student/);
  });

  test('[TCMS-ACCOUNT-08] Đăng xuất quay về trang đăng nhập và không vào lại được trang cần quyền', async ({ page }) => {
    await loginUi(page, accounts.student1);
    await page.getByRole('button', { name: /^Tài khoản/ }).click();
    await page.getByText(/Đăng xuất/).click();
    await expect(page).toHaveURL(/\/login|\/$/);
    await page.goto('/student/classes');
    await expect(page).toHaveURL(/\/login/);
  });

  test('[TCMS-ACCOUNT-02] Học sinh truy cập trang của giáo viên bị chặn', async ({ page }) => {
    await loginUi(page, accounts.student1);
    await page.goto('/teacher/tuition');
    await expect(page).not.toHaveURL(/\/teacher\/tuition/);
  });
});
