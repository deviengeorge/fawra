import { expect, test } from '@playwright/test';
import { acknowledge, at, button, card, chip, createRoom, dialog, nav, startSession } from './helpers';

test.beforeEach(async ({ page }) => {
  await at(page, 0);
  await createRoom(page);
});

/** علي plays alone for an hour, then the clock is stopped and the check opened */
const oneHour = async (page: import('@playwright/test').Page) => {
  await startSession(page, ['علي', 'عمر']);
  await chip(page, 'علي').click();
  await button(page, 'ابدأ سنجل').click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
  await at(page, 60);
  await button(page, 'الحساب').click();
  await acknowledge(page, 'قول للستاف يوقف العداد');
};

test('receipt is available before paying', async ({ page }) => {
  await oneHour(page);
  await card(page, 'علي').getByRole('button', { name: 'الإيصال' }).click();
  await expect(dialog(page)).toContainText('60 ج');
});

test('group summary is one message', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await oneHour(page);
  await button(page, 'ابعت الملخص للجروب').click();
  await expect(page.getByRole('status')).toHaveText('الملخص اتنسخ، الزقه في الجروب');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('علي: 60 ج');
});
