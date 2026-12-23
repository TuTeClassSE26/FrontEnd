import { expect, test } from '@playwright/test';
import { accounts, apiAs, loginUi } from '../support/helpers';

/**
 * System test - Assignment Management (không AI): học sinh làm bài trắc nghiệm đã seed
 * "Kiểm tra 15 phút — Đại số lớp 9" (lớp Toán 9A) trên giao diện, nộp bài, giáo viên thấy bài nộp.
 * Dùng student6 (integration test không dùng tài khoản này). Chạy lại cần reset stack.
 */
const EXAM_ID = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeee01';
const EXAM_TITLE = 'Kiểm tra 15 phút — Đại số lớp 9';
const STUDENT = 'student6@tuteclass.local';

test.describe.serial('Assignment Management - làm và nộp bài', () => {
  test('[TCMS-ASSIGN-01] Học sinh thấy bài kiểm tra trong danh sách bài tập của lớp', async ({ page }) => {
    await loginUi(page, STUDENT);
    await page.goto('/student/assignments?classId=55555555-5555-5555-5555-555555555501');
    await page.getByRole('textbox', { name: 'Tìm bài tập' }).fill('Kiểm tra 15 phút');
    await expect(page.getByRole('table', { name: 'Danh sách bài tập' }).getByText(EXAM_TITLE)).toBeVisible();
  });

  test('[TCMS-ASSIGN-03] Học sinh làm bài trắc nghiệm, nộp và hệ thống tự chấm', async ({ page }) => {
    const api = await apiAs(STUDENT);
    const exam = await (await api.get(`/api/student/exams/${EXAM_ID}`)).json();
    test.skip(!['NotStarted', 'InProgress'].includes(exam.attemptStatus), 'student6 đã làm bài; reset stack test để chạy lại');

    await loginUi(page, STUDENT);
    await page.goto('/student/assignments?classId=55555555-5555-5555-5555-555555555501');
    await page.getByRole('textbox', { name: 'Tìm bài tập' }).fill('Kiểm tra 15 phút');
    const row = page.getByRole('row', { name: new RegExp(EXAM_TITLE) });
    await row.getByRole('button', { name: /Làm bài|Bắt đầu|Tiếp tục/ }).click();
    const startConfirm = page.getByRole('button', { name: /Bắt đầu làm bài|Bắt đầu|Đồng ý/ });
    if (await startConfirm.first().isVisible({ timeout: 3000 }).catch(() => false)) await startConfirm.first().click();
    await expect(page).toHaveURL(/\/student\/assignments\/.+\/attempts\//);

    // Câu 1: 2x+3 với x=4 → 11 ; Câu 2: 3x−6=0 → x = 2 ; Câu 3: số chính phương → 16
    // Chế độ chống gian lận: khi thoát toàn màn hình sẽ hiện hộp "Tiếp tục làm bài"
    const resume = page.getByRole('dialog', { name: 'Tiếp tục làm bài' }).getByRole('button', { name: 'Tiếp tục làm bài' });
    const dismissProctor = async () => { if (await resume.isVisible().catch(() => false)) await resume.click(); };
    await expect(resume).toBeVisible();
    await resume.click();
    await expect(resume).toBeHidden();
    for (const answer of ['11', 'x = 2', '16']) {
      await dismissProctor();
      const option = page.getByRole('button', { name: new RegExp(`^[A-D] ${answer}$`) });
      // bấm lại đáp án đang chọn sẽ bỏ chọn (khi tiếp tục bài đang làm dở)
      if ((await option.getAttribute('aria-pressed')) !== 'true') await option.click();
      await expect(option).toHaveAttribute('aria-pressed', 'true');
      await dismissProctor();
      const next = page.getByRole('button', { name: /Câu (tiếp|sau)|Tiếp theo/ });
      if (await next.isVisible().catch(() => false) && await next.isEnabled().catch(() => false)) await next.click();
    }
    await expect(page.getByText('Đã làm 3/3 câu')).toBeVisible();
    await dismissProctor();
    await page.getByRole('button', { name: /Nộp bài/ }).first().click();
    const confirmDialog = page.getByRole('dialog', { name: 'Xác nhận nộp bài' });
    await expect(confirmDialog.getByText('3/3 câu')).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Nộp bài' }).click();

    await expect(page.getByText(/đã nộp|nộp bài thành công|kết quả/i).first()).toBeVisible({ timeout: 20_000 });

    const after = await (await api.get(`/api/student/exams/${EXAM_ID}`)).json();
    expect(after.attemptStatus).toBe('Graded');
    await api.dispose();
  });

  test('[TCMS-ASSIGN-04] Giáo viên thấy bài nộp của học sinh với điểm 10/10', async ({ page }) => {
    await loginUi(page, accounts.teacher);
    await page.goto(`/teacher/assignments/${EXAM_ID}/grading`);
    const api = await apiAs(accounts.teacher);
    const grading = await (await api.get(`/api/assignments/${EXAM_ID}/grading`)).json();
    const row = grading.students.find((s: { name: string }) => s.name === 'Quang Huy');
    expect(row, 'student6 = Quang Huy phải có bài nộp').toBeTruthy();
    expect(row.finalScore).toBe(10);
    await expect(page.getByText('Quang Huy').first()).toBeVisible();
    await api.dispose();
  });
});
