import { expect, test } from '@playwright/test';
import { acknowledge, at, button, chip, createRoom, dialog, nav, card, startSession } from './helpers';

test('picking who paid the shop shows who owes them', async ({ page }) => {
  await at(page, 0);
  await createRoom(page);
  await startSession(page, ['علي', 'عمر']);
  await chip(page, 'علي').click();
  await chip(page, 'عمر').click();
  await button(page, /ابدأ/).click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
  await at(page, 60);
  await button(page, 'الحساب').click();
  await button(page, 'وقّف العداد وحاسب').click();
  await acknowledge(page, 'قول للستاف يوقف العداد');
  await page.getByRole('group', { name: 'مين دفع للمحل؟' }).getByRole('button', { name: 'علي' }).click();
  await button(page, 'تم الدفع').click();
  await dialog(page).getByRole('button', { name: 'أيوه، اتدفع' }).click();
  await nav(page, 'السجل');
  await expect(card(page, 'عمر')).toContainText('لـ علي');
  await expect(card(page, 'عمر')).toContainText('30');
});
