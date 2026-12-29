import { expect, test } from '@playwright/test';
import { acknowledge, at, button, chip, createRoom, open, card, startSession } from './helpers';

test('a budget warns on the pitch once the total gets close', async ({ page }) => {
  await at(page, 0);
  await createRoom(page);
  await startSession(page, ['علي']);
  await chip(page, 'علي').click();
  await button(page, /ابدأ/).click();
  await acknowledge(page, 'قول للستاف يشغّل سنجل');
  await at(page, 30);
  await button(page, 'الحساب').click();
  await open(page, 'علي');
  await card(page, 'علي').getByLabel('معاه كام؟ (اختياري)').fill('30');
  await card(page, 'علي').getByRole('button', { name: 'احفظ' }).click();
  await expect(card(page, 'علي')).toContainText('عدّى اللي معاه');
});
