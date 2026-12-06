import { defineConfig, devices } from '@playwright/test';

/**
 * System test (E2E) chạy trên stack Docker test của BackEnd:
 *   cd ../BackEnd && docker compose -f docker-compose.test.yml -p tuteclass-test up -d --build
 * FE (nginx) ở :18081 gọi API ở :18080.
 *   npx playwright test            # chạy toàn bộ
 *   npx playwright show-report e2e-report
 */
export default defineConfig({
  testDir: './e2e/specs',
  // Các kịch bản chia sẻ dữ liệu theo chuỗi (tạo lớp → mời → duyệt ...) nên chạy tuần tự.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['junit', { outputFile: 'e2e-report/junit.xml' }],
    ['json', { outputFile: 'e2e-report/results.json' }],
    ['html', { outputFolder: 'e2e-report/html', open: 'never' }],
  ],
  outputDir: 'test-results/e2e',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:18081',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off',
    viewport: { width: 1440, height: 900 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
});
