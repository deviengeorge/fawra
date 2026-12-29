import { expect, test } from '@playwright/test';

test('English from the link, kept after reload, and back to Arabic from settings', async ({ page }) => {
  await page.goto('/app/?lang=en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.goto('/app/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.getByRole('button', { name: 'عربي' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'الإعدادات' })).toBeVisible();
});
