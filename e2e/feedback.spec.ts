import { expect, test, type Page } from '@playwright/test';
import { acknowledge, at, button, chip, createRoom, dialog, hold, nav, startSession } from './helpers';

// write down what the phone is asked to play and buzz
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { fx: log });
    navigator.vibrate = (pattern) => {
      log.push(`buzz ${[pattern].flat().join(',')}`);
      return true;
    };
    for (const [name, node] of [
      ['tone', OscillatorNode],
      ['noise', AudioBufferSourceNode],
    ] as const) {
      const start = node.prototype.start;
      node.prototype.start = function (this: OscillatorNode, when?: number) {
        log.push(name);
        start.call(this, when);
      };
    }
  });
  await at(page, 0);
  await createRoom(page);
});

/** Everything since the last call. */
const fx = (page: Page) => page.evaluate(() => (window as unknown as { fx: string[] }).fx.splice(0));

const begin = async (page: Page) => {
  await startSession(page, ['علي', 'عمر']);
  await chip(page, 'علي').click();
  await chip(page, 'عمر').click();
  await fx(page);
  await button(page, 'ابدأ سنجل').click();
};

test('match moments sound and buzz', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (e) => errors.push(e));
  await begin(page);
  expect(await fx(page)).toEqual(['buzz 30', 'tone', 'tone']); // one whistle and its trill
  await acknowledge(page, 'قول للستاف يشغّل سنجل');

  await button(page, /^الطلبات/).click();
  await hold(page, button(page, /^بيبسي/));
  // the hold buzzes, then the round clicks once however many are playing
  expect(await fx(page)).toEqual(['buzz 15', 'buzz 15', 'tone']);

  await button(page, /^الماتش/).click();
  await button(page, '+ سجّل نتيجة').click();
  await dialog(page).getByRole('button', { name: 'علي' }).click();
  await dialog(page).getByLabel('جوان الكسبان').fill('3');
  await dialog(page).getByLabel('جوان الخسران').fill('1');
  await button(page, 'احفظ النتيجة').click();
  expect(await fx(page)).toEqual(['buzz 40,60,40', 'noise']);
  expect(errors).toEqual([]);
});

test('the home toggle silences sound and buzz, and stays off', async ({ page }) => {
  await nav(page, 'الرئيسية');
  await button(page, 'الصوت والاهتزاز').click();
  await page.reload();
  await expect(button(page, 'الصوت والاهتزاز')).toHaveAttribute('aria-pressed', 'false');
  await begin(page);
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
  await hold(page, button(page, 'إيقاف'));
  await acknowledge(page, 'قول للستاف يوقف العداد');
  expect(await fx(page)).toEqual([]);
});

test('the draw changes nothing until applied, and never starts the clock', async ({ page }) => {
  await startSession(page, ['علي', 'عمر', 'سيف']);
  await button(page, 'قرعة: مين يلعب؟').click();
  await button(page, 'اعمل القرعة').click();
  await button(page, 'إغلاق').click();
  await expect(page.locator('.pitch')).toHaveCount(0);

  await button(page, 'قرعة: مين يلعب؟').click();
  await button(page, 'اعمل القرعة').click();
  await button(page, 'طبّق').click();
  await expect(page.locator('.pitch .chip')).toHaveCount(2);
  await expect(page.getByText(/^الدور: 1\./)).toBeVisible();
  await expect(button(page, 'ابدأ سنجل')).toBeVisible();
});
