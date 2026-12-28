import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { acknowledge, at, button, card, chip, createRoom, dialog, nav, startSession, hold, open } from './helpers';

test.beforeEach(async ({ page }) => {
  await at(page, 0);
  await createRoom(page);
});

test('a full night: timers, staff alerts, orders, check, receipts, history', async ({ page }) => {
  await startSession(page, ['علي', 'عمر', 'سارة', 'محمد', 'هاني']);

  await chip(page, 'علي').click();
  await chip(page, 'عمر').click();
  await button(page, 'ابدأ سنجل').click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');

  await at(page, 30);
  await chip(page, 'سارة').click();
  await chip(page, 'محمد').click();
  // a fifth player cannot be selected
  await chip(page, 'هاني').click();
  await expect(chip(page, 'هاني')).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'طبّق مالتي').click();
  await acknowledge(page, 'قول للستاف يحوّل مالتي');

  await at(page, 60);
  for (const name of ['عمر', 'سارة', 'محمد']) await chip(page, name).click();
  await button(page, 'طبّق سنجل').click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');

  await button(page, /^الطلبات/).click();
  await button(page, /^بيبسي/).click();
  await dialog(page).getByRole('button', { name: 'عمر' }).click();
  await button(page, 'تمام').click();
  await button(page, /^شاي/).click();
  await dialog(page).getByRole('button', { name: 'هاني' }).click();
  await button(page, 'تمام').click();

  await button(page, /^الماتش/).click();
  await at(page, 90);
  await expect(chip(page, 'علي')).toContainText('1:30:00');
  await hold(page, button(page, 'إيقاف'));
  await acknowledge(page, 'قول للستاف يوقف العداد');
  await button(page, 'الحساب').click();

  for (const [name, total] of [
    ['علي', 57],
    ['عمر', 47],
    ['سارة', 12],
    ['محمد', 12],
    ['هاني', 15],
  ] as const) {
    await expect(card(page, name).locator('.money')).toHaveText(`${total} ج`);
  }
  await expect(page.locator('.totals b')).toHaveText(['140 ج', '143 ج']);

  await button(page, 'تم الدفع').click();
  await button(page, 'أيوه، اتدفع').click();
  await open(page, 'عمر');
  await card(page, 'عمر').getByRole('button', { name: 'الإيصال' }).click();

  await expect(dialog(page).getByRole('img', { name: /إيصال عمر/ })).toBeVisible();
  await expect(button(page, 'ابعت PDF')).toHaveCount(0);
  await button(page, /بالتفاصيل/).click();
  await expect(dialog(page).getByRole('link', { name: 'ابعت رسالة' })).toHaveAttribute(
    'href',
    new RegExp(encodeURIComponent('مع ')),
  );
  await expect(dialog(page).getByRole('link', { name: 'ابعت رسالة' })).toHaveAttribute('href', /wa\.me/);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'ابعت صورة').click()]);
  const file = test.info().outputPath(download.suggestedFilename());
  await download.saveAs(file);
  const bytes = await readFile(file);
  expect(bytes.subarray(0, 4).toString('latin1')).toBe('\x89PNG');
  expect(bytes.length).toBeGreaterThan(5000);
  await dialog(page).screenshot({ path: test.info().outputPath('receipt-dialog.png') });
  await button(page, 'إقفل').click();

  await nav(page, 'السجل');
  await expect(card(page, 'أرينا')).toContainText('143 ج');
});

test('a running timer survives reload; forgotten stop can be fixed', async ({ page }) => {
  await startSession(page, ['علي', 'عمر']);
  await chip(page, 'علي').click();
  await button(page, 'ابدأ سنجل').click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');

  await at(page, 120);
  await page.reload();
  await expect(chip(page, 'علي')).toContainText('2:00:00');

  await button(page, 'الحساب').click();
  await button(page, 'وقّف العداد وحاسب').click();
  await acknowledge(page, 'قول للستاف يوقف العداد');
  await expect(page).toHaveURL(/\/check\//);
  await expect(card(page, 'علي').locator('.money')).toHaveText('120 ج');

  await button(page, /عدّل الأوقات/).click();
  const end = dialog(page).getByLabel('لحد');
  await end.fill('2026-05-01T19:00');
  await button(page, 'احفظ الأوقات').click();
  await expect(dialog(page).getByRole('alert')).toHaveText('النهاية لازم تبقى بعد البداية');
  await end.fill('2026-05-01T21:00');
  await button(page, 'احفظ الأوقات').click();
  await expect(card(page, 'علي').locator('.money')).toHaveText('60 ج');
});

test('price changes do not alter the running session', async ({ page }) => {
  await startSession(page, ['علي']);
  await nav(page, 'الرومات');
  await button(page, 'عدّل').click();
  await dialog(page).getByLabel('سعر السنجل في الساعة').fill('100');
  await button(page, 'احفظ').click();
  await nav(page, 'الرئيسية');
  await page.getByRole('link', { name: /كمّل الماتش/ }).click();
  await chip(page, 'علي').click();
  await button(page, 'ابدأ سنجل').click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
  await at(page, 60);
  await expect(chip(page, 'علي')).toContainText('60 ج');
});

test('backup export, bad import, restore', async ({ page }) => {
  await nav(page, 'الإعدادات');
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'احفظ نسخة').click()]);
  const file = test.info().outputPath('backup.txt');
  await download.saveAs(file);

  const input = page.locator('input[type=file]');
  await input.setInputFiles({ name: 'bad.txt', mimeType: 'text/plain', buffer: Buffer.from('nope') });
  await expect(page.getByRole('status')).toHaveText('الملف ده مش نسخة سليمة');

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await input.setInputFiles(file);
  await dialog(page).getByRole('button', { name: 'استرجع', exact: true }).click();
  await nav(page, 'الرومات');
  await expect(card(page, 'أرينا')).toBeVisible();
});

test('settings: transfer number is kept, erase all empties the phone', async ({ page }) => {
  await nav(page, 'الإعدادات');
  const number = page.getByLabel('إنستاباي أو رقم محفظة');
  await number.fill('01000000000');
  await button(page, 'احفظ الرقم').click();
  await page.reload();
  await expect(number).toHaveValue('01000000000');
  await button(page, 'امسح كل البيانات').click();
  await dialog(page).getByRole('button', { name: 'امسح كل حاجة' }).click();
  await expect(page.getByRole('status')).toHaveText('كل البيانات اتمسحت');
  await expect(number).toHaveValue('');
});

test('two open tabs do not overwrite each other', async ({ page, context }) => {
  const other = await context.newPage();
  await page.goto('/app/players');
  await other.goto('/app/players');
  for (const [tab, name] of [
    [page, 'علي'],
    [other, 'منى'],
  ] as const) {
    await tab.getByPlaceholder('اسم جديد').fill(name);
    await tab.getByRole('button', { name: 'ضيف', exact: true }).click();
  }
  await page.reload();
  await expect(page.getByRole('listitem')).toHaveCount(2);
});

test('a full phone warns instead of going blank', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.goto('/app/players');
  await page.getByPlaceholder('اسم جديد').fill('علي');
  await page.getByRole('button', { name: 'ضيف', exact: true }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('alert')).toContainText('مش بتتحفظ');
});
