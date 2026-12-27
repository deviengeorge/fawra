import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { at, button, chip, createRoom, dialog, startSession } from './helpers';

test.beforeEach(async ({ page }) => {
  await at(page, 0);
  await createRoom(page);
});

const violations = async (page: import('@playwright/test').Page) =>
  (await new AxeBuilder({ page }).include('.sheet').analyze()).violations.map((v) => v.id);

test('outside tap and Escape close, focus returns to the opener', async ({ page }) => {
  const opener = button(page, '+ روم جديدة');
  await opener.click();
  await expect(page.getByRole('dialog', { name: 'الروم' })).toBeVisible();
  expect(await violations(page)).toEqual([]);
  await page.mouse.click(10, 10);
  await expect(dialog(page)).toHaveCount(0);
  await expect(opener).toBeFocused();

  await opener.click();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('staff alert cannot be dismissed by mistake', async ({ page }) => {
  await startSession(page, ['علي']);
  await chip(page, 'علي').click();
  await button(page, 'ابدأ سنجل').click();
  const alert = page.getByRole('alertdialog');
  await expect(alert).toBeVisible();
  expect(await violations(page)).toEqual([]);
  await page.mouse.click(10, 10);
  await page.keyboard.press('Escape');
  await expect(alert).toBeVisible();
});
