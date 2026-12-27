import { test } from '@playwright/test';
import { acknowledge, at, button, card, chip, createRoom, nav, startSession } from './helpers';

// screenshots for design review: SHOTS=dir npx playwright test shots
test.skip(!process.env.SHOTS, 'set SHOTS=<dir> to capture screens');

test('capture screens', async ({ page }) => {
  const shot = (name: string) => page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${process.env.SHOTS}/landing.png`, fullPage: true });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: `${process.env.SHOTS}/desktop.png`, fullPage: true });
  await page.setViewportSize(size);
  await at(page, 0);
  await createRoom(page);
  await nav(page, 'الرئيسية');
  await page.waitForTimeout(900);
  await shot('home');
  await startSession(page, ['علي', 'عمر', 'سارة']);
  await chip(page, 'علي').click();
  await chip(page, 'عمر').click();
  await button(page, 'ابدأ سنجل').click();
  await page.waitForTimeout(400);
  await shot('alert');
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
  await at(page, 47);
  await page.waitForTimeout(1200);
  await shot('live');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot('desktop-live');
  await page.setViewportSize(size);
  await chip(page, 'عمر').click();
  await chip(page, 'سارة').click();
  await page.waitForTimeout(500);
  await shot('subs');
  await button(page, 'الحساب').click();
  await acknowledge(page, 'قول للستاف يوقف العداد');
  await page.waitForTimeout(900);
  await shot('check');
  await button(page, 'تم الدفع').click();
  await button(page, 'أيوه، اتدفع').click();
  await card(page, 'علي').getByRole('button', { name: 'الإيصال' }).click();
  await button(page, 'ابعت PDF').and(page.locator(':enabled')).waitFor();
  await shot('receipt');
});
