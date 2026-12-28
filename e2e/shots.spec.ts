import { devices, test } from '@playwright/test';
import { acknowledge, at, button, card, chip, createRoom, dialog, nav, startSession, open } from './helpers';

// every screen at phone size: SHOTS=dir npx playwright test shots
test.skip(!process.env.SHOTS, 'set SHOTS=<dir> to capture screens');

const PHONES = {
  pixel: devices['Pixel 7'].viewport,
  small: { width: 360, height: 640 },
};

for (const [phone, viewport] of Object.entries(PHONES)) {
  test.describe(phone, () => {
    test.use({ viewport });
    test('capture screens', async ({ page }) => {
      test.setTimeout(90_000);
      let n = 0;
      const shot = async (name: string) => {
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${process.env.SHOTS}/${phone}-${String(++n).padStart(2, '0')}-${name}.png` });
      };
      const close = async () => {
        await page.keyboard.press('Escape');
      };

      // a fixed clock stalls fades, which leaves dimmed screens in the captures
      await page.addInitScript(() =>
        addEventListener('DOMContentLoaded', () => {
          const style = document.createElement('style');
          style.textContent =
            '*,*::before,*::after{animation:none!important;transition:none!important}' +
            '.backdrop[data-state=closed],.sheet[data-state=closed]{display:none!important}' +
            '.backdrop[data-state=open]{opacity:1!important}';
          document.head.append(style);
        }),
      );

      await page.goto('/');
      await shot('landing');
      await at(page, 0);
      await page.goto('/app/');
      await shot('home-empty');
      await nav(page, 'الزباين');
      await shot('players-empty');
      await nav(page, 'الرومات');
      await shot('rooms-empty');
      await nav(page, 'السجل');
      await shot('history-empty');
      await createRoom(page);
      await shot('rooms');
      await button(page, 'عدّل').click();
      await shot('room-form');
      await close();
      await nav(page, 'الرئيسية');
      await shot('home');
      await startSession(page, ['علي', 'عمر', 'سارة', 'محمد', 'عبدالرحمن السيد']);
      await shot('live-idle');
      await button(page, '+ ضيف للروم').click();
      await shot('add-player');
      await close();
      await chip(page, 'علي').click();
      await chip(page, 'عمر').click();
      await button(page, 'ابدأ سنجل').click();
      await shot('alert');
      await acknowledge(page, 'قول للستاف يشغّل سنجل');
      await at(page, 47);
      await button(page, /^الطلبات/).click();
      await button(page, /^بيبسي/).click();
      await shot('order');
      await dialog(page).getByRole('button', { name: 'علي' }).click();
      await button(page, 'تمام').click();
      await shot('live');
      for (const [item, who] of [
        [/^شاي/, ['عمر', 'سارة']],
        [/^بيبسي/, ['علي', 'عمر']],
      ] as const) {
        await button(page, item).click();
        for (const name of who) await dialog(page).getByRole('button', { name }).click();
        await button(page, 'تمام').click();
      }
      await page.mouse.wheel(0, 500);
      await shot('orders');
      await page.mouse.wheel(0, 2000);
      await shot('live-bottom');
      await button(page, /^الماتش/).click();
      await page.mouse.wheel(0, -4000);
      await shot('match');
      await button(page, 'قرعة: مين يلعب؟').click();
      await button(page, 'اعمل القرعة').click();
      await shot('draw');
      await button(page, 'إغلاق').click();
      await button(page, '+ سجّل نتيجة').click();
      await dialog(page).getByRole('button', { name: 'علي' }).click();
      await dialog(page).getByLabel('جوان الكسبان').fill('4');
      await dialog(page).getByLabel('جوان الخسران').fill('1');
      await button(page, 'احفظ النتيجة').click();
      await page.mouse.wheel(0, 2000);
      await shot('result');
      await page.mouse.wheel(0, -4000);
      await chip(page, 'سارة').click();
      await shot('live-subs');
      await button(page, 'الحساب').click();
      await button(page, 'وقّف العداد وحاسب').click();
      await acknowledge(page, 'قول للستاف يوقف العداد');
      await shot('check');
      await page.mouse.wheel(0, 3000);
      await shot('check-bottom');
      await button(page, /عدّل الأوقات/).click();
      await shot('periods');
      await close();
      await button(page, 'تم الدفع').click();
      await shot('confirm');
      await button(page, 'أيوه، اتدفع').click();
      await open(page, 'علي');
      await card(page, 'علي').getByRole('button', { name: 'الإيصال' }).click();
      await shot('receipt');
      await close();
      await nav(page, 'السجل');
      await shot('history');
      await nav(page, 'الزباين');
      await shot('players');
      await nav(page, 'الإعدادات');
      await shot('backup');
    });
  });
}
