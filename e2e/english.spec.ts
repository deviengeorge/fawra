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

test('English landing tour runs and opens the app in English', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('.slide.on h3')).toContainText('Add the room');
  await page.getByRole('button', { name: 'Step 2: Tap who is playing' }).click();
  await expect(page.locator('.slide.on h3')).toContainText('Tap who is playing');
  await expect(page.getByRole('button', { name: 'Play tour' })).toBeVisible();
  await page.getByRole('link', { name: 'Open the app', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});
