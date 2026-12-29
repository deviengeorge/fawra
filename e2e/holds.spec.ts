import { expect, test } from '@playwright/test';
import { acknowledge, at, button, chip, createRoom, dialog, hold, nav, open, startSession } from './helpers';

test.beforeEach(async ({ page }) => {
  await at(page, 0);
  await createRoom(page);
});

const onPitch = async (page: import('@playwright/test').Page) => {
  await startSession(page, ['علي', 'عمر']);
  await chip(page, 'علي').click();
  await chip(page, 'عمر').click();
  await button(page, 'ابدأ سنجل').click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
};

test('holding a player opens his menu without moving him', async ({ page }) => {
  await onPitch(page);
  await at(page, 60);
  await hold(page, chip(page, 'علي'));
  await expect(dialog(page)).toContainText('30 ج');
  await dialog(page).getByRole('button', { name: /بيبسي/ }).click();
  await expect(dialog(page).getByRole('link', { name: 'ابعتله واتساب' })).toBeVisible();
  await button(page, 'إقفل').click();
  await expect(chip(page, 'علي')).toHaveAttribute('aria-pressed', 'true');
  await button(page, /^الطلبات/).click();
  await expect(page.locator('li')).toHaveText([/بيبسي.*20 ج/]);
});

test('holding a drink orders one for everyone on the pitch; holding an order repeats it', async ({ page }) => {
  await onPitch(page);
  await button(page, /^الطلبات/).click();
  await hold(page, button(page, /^بيبسي/));
  await expect(page.locator('li')).toHaveCount(2);
  await button(page, /الغي الدور/).click();
  await expect(page.locator('li')).toHaveCount(0);
  await hold(page, button(page, /^بيبسي/));
  await hold(page, page.locator('li').first());
  await expect(page.locator('li').first()).toContainText('×2');
  // a button inside the row keeps its own press
  await hold(page, page.locator('li').first().getByRole('button', { name: 'امسح الطلب' }));
  await expect(page.locator('li').first()).not.toContainText('×2');
});

test('holding a saved session asks to delete it', async ({ page }) => {
  await onPitch(page);
  await at(page, 60);
  await hold(page, button(page, 'إيقاف'));
  await acknowledge(page, 'قول للستاف يوقف العداد');
  await button(page, 'الحساب').click();
  await button(page, 'تم الدفع').click();
  await button(page, 'أيوه، اتدفع').click();
  await nav(page, 'السجل');
  await hold(page, page.locator('a.card'));
  await button(page, 'امسح القعدة').click();
  await expect(page.locator('a.card')).toHaveCount(0);
});

test('a tap does not stop the clock, a hold does', async ({ page }) => {
  await onPitch(page);
  await button(page, 'إيقاف').click();
  await expect(page.getByRole('status')).toHaveText('دوس مطوّل علشان توقف');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await hold(page, button(page, 'إيقاف'));
  await acknowledge(page, 'قول للستاف يوقف العداد');
});

test('holding a room on home edits it', async ({ page }) => {
  await nav(page, 'الرئيسية');
  await hold(page, page.locator('button.card', { hasText: 'أرينا' }));
  await expect(page.getByRole('dialog', { name: 'الروم' })).toBeVisible();
});

test('holding a player or a room in their lists edits it', async ({ page }) => {
  await hold(page, page.locator('.card strong', { hasText: 'أرينا' }));
  await expect(page.getByRole('dialog', { name: 'الروم' })).toBeVisible();
  await button(page, 'إقفل').click();
  await startSession(page, ['علي']);
  await nav(page, 'الزباين');
  await hold(page, page.locator('li', { hasText: 'علي' }));
  await expect(page.getByRole('dialog', { name: 'تعديل الزبون' })).toBeVisible();
});

test('the receipt does not move while it loads or switches detail', async ({ page }) => {
  await onPitch(page);
  await at(page, 60);
  await hold(page, button(page, 'إيقاف'));
  await acknowledge(page, 'قول للستاف يوقف العداد');
  await button(page, 'الحساب').click();
  await open(page, 'علي');
  await page.getByRole('button', { name: 'الإيصال' }).first().click();
  const send = button(page, /ابعت صورة|بيتجهز/);
  await expect(dialog(page).getByRole('img', { name: /إيصال/ })).toBeVisible();
  await page.waitForTimeout(500); // the sheet has finished sliding in
  const before = await send.boundingBox();
  // watch every frame across the switch, not just the end state
  await page.evaluate(() => {
    const seen: number[] = ((window as unknown as { tops: number[] }).tops = []);
    const look = () => {
      seen.push(Math.round(document.querySelector('.receipt-frame')!.getBoundingClientRect().height));
      requestAnimationFrame(look);
    };
    look();
  });
  for (let i = 0; i < 2; i++) {
    await button(page, /بالتفاصيل/).click();
    await page.waitForTimeout(400);
  }
  expect(await send.boundingBox()).toEqual(before);
  expect(new Set(await page.evaluate(() => (window as unknown as { tops: number[] }).tops)).size).toBe(1);
});

test('the match screen never scrolls sideways on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await onPitch(page);
  await button(page, /^الطلبات/).click();
  await button(page, /^بيبسي/).click();
  await dialog(page).getByRole('button', { name: 'علي' }).click();
  await button(page, 'تمام').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
    0,
  );
});
