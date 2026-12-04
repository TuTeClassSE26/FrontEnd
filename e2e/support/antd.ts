import type { Page } from '@playwright/test';

/** Chọn một option của antd Select theo nhãn combobox và title của option (danh sách ảo hoá). */
export async function pickSelect(page: Page, comboName: string | RegExp, optionTitle: string): Promise<void> {
  await page.getByRole('combobox', { name: comboName }).click();
  const option = page.locator(`.ant-select-dropdown:visible .ant-select-item-option[title="${optionTitle}"]`);
  // Danh sách ảo hoá: cuộn bằng phím xuống tới khi option xuất hiện.
  for (let i = 0; i < 40 && (await option.count()) === 0; i++) {
    await page.keyboard.press('ArrowDown');
  }
  await option.click();
}
