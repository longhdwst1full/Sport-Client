import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Kiểm tra độ tương phản của thẻ sản phẩm trên dữ liệu thật của `/products`.
// `/products` render ở server và client dùng luôn dữ liệu đó, nên `page.route` không có lời gọi nào để chặn
// (trình duyệt không gọi lại API); vì vậy không dùng fixture mà đọc thẳng thẻ đang hiển thị.
for (const width of [390, 1440]) {
  test(`Product card contrast on real catalog data @${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/products');
    const cards = page.locator('main article');
    await expect(cards.first()).toBeVisible({ timeout: 15_000 });
    const results = await new AxeBuilder({ page }).include('main article').withRules(['color-contrast']).analyze();
    expect(results.violations).toEqual([]);
    // Thẻ chưa có bảng giá (nếu dữ liệu có) phải dùng màu chữ đủ tương phản.
    const consult = page.locator('main article').getByText('Liên hệ tư vấn');
    if ((await consult.count()) > 0) {
      await expect(consult.first()).toHaveCSS('color', 'rgb(82, 82, 82)');
    }
  });
}

test('Mobile search disclosure focuses input and Escape restores trigger', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products');
  const trigger = page.getByRole('button', { name: 'Tìm sản phẩm', exact: true });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const input = page.locator('#mobile-search-panel').getByRole('combobox');
  await expect(input).toBeFocused();
  await input.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});
