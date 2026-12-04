import { expect, type APIRequestContext, type Page, request } from '@playwright/test';

/** Stack Docker test (BackEnd/docker-compose.test.yml). */
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:18080';
export const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? 'http://localhost:18025';
export const SEED_PASSWORD = 'Password123!';

export const accounts = {
  teacher: 'teacher@tuteclass.local',
  admin: 'admin@tuteclass.local',
  student1: 'student1@tuteclass.local',
  student2: 'student2@tuteclass.local',
} as const;

export const RUN_ID = new Date().toISOString().replace(/\D/g, '').slice(4, 12);

export function uniqueEmail(prefix: string): string {
  return `e2e-${prefix}-${RUN_ID}-${Math.random().toString(36).slice(2, 7)}@tuteclass.test`;
}

/** Đăng nhập qua giao diện. */
export async function loginUi(page: Page, email: string, password = SEED_PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.getByPlaceholder('Nhập email của bạn').fill(email);
  await page.getByPlaceholder('Nhập mật khẩu').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
}

/** Đăng xuất bằng cách xoá phiên trên trình duyệt (dùng giữa các vai trò). */
export async function resetSession(page: Page): Promise<void> {
  await page.context().clearCookies();
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

/** Client gọi API trực tiếp, dùng để chuẩn bị dữ liệu hoặc kiểm chứng kết quả sau thao tác UI. */
export async function apiAs(email: string, password = SEED_PASSWORD): Promise<APIRequestContext> {
  const anon = await request.newContext({ baseURL: API_URL });
  const res = await anon.post('/api/auth/login', { data: { email, password } });
  expect(res.status(), `login ${email}`).toBe(200);
  const { accessToken } = await res.json();
  await anon.dispose();
  return request.newContext({ baseURL: API_URL, extraHTTPHeaders: { Authorization: `Bearer ${accessToken}` } });
}

/** Chờ thư trong Mailpit và trả về nội dung HTML + text. */
export async function waitForMail(to: string, subjectContains?: string, timeoutMs = 20_000): Promise<string> {
  const ctx = await request.newContext({ baseURL: MAILPIT_URL });
  const deadline = Date.now() + timeoutMs;
  try {
    while (Date.now() < deadline) {
      const search = await (await ctx.get(`/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
      for (const m of search.messages ?? []) {
        if (subjectContains && !String(m.Subject).toLowerCase().includes(subjectContains.toLowerCase())) continue;
        const full = await (await ctx.get(`/api/v1/message/${m.ID}`)).json();
        return `${full.HTML ?? ''}\n${full.Text ?? ''}`;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    throw new Error(`Không thấy email tới ${to}`);
  } finally {
    await ctx.dispose();
  }
}

/** Antd message/notification toast. */
export function toast(page: Page) {
  return page.locator('.ant-message-notice, .ant-notification-notice');
}
