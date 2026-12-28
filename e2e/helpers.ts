import { expect, type Locator, type Page } from '@playwright/test';

export const T0 = new Date('2026-05-01T20:00:00+03:00').getTime();
export const at = (page: Page, minutes: number) => page.clock.setFixedTime(T0 + minutes * 60_000);
export const dialog = (page: Page) =>
  page.locator('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');
export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
export const chip = (page: Page, name: string) => page.locator('button.chip', { hasText: name });
export const card = (page: Page, name: string) =>
  page.locator('.card').filter({ has: page.locator('strong', { hasText: name }) });
/** Opens a player's row on the check screen. */
export const open = (page: Page, name: string) => card(page, name).locator('summary').click();
/** A long press, the way a finger does it. */
export const hold = async (page: Page, target: Locator) => {
  await target.scrollIntoViewIfNeeded();
  await target.hover();
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
};
export const nav = (page: Page, name: string) => page.locator('nav').getByRole('link', { name }).click();

export async function createRoom(page: Page) {
  await page.goto('/app/rooms');
  await button(page, '+ روم جديدة').click();
  await dialog(page).getByLabel('الاسم').fill('أرينا');
  await dialog(page).getByLabel('سعر السنجل في الساعة').fill('60');
  await dialog(page).getByLabel('سعر المالتي في الساعة').fill('90');
  for (const [i, [item, price]] of [
    ['بيبسي', '20'],
    ['شاي', '15'],
  ].entries()) {
    await button(page, '+ صنف').click();
    await dialog(page).getByPlaceholder('الصنف').nth(i).fill(item);
    await dialog(page).getByPlaceholder('السعر').nth(i).fill(price);
  }
  await button(page, 'احفظ').click();
  await expect(card(page, 'أرينا')).toContainText('2 صنف');
}

export async function startSession(page: Page, players: string[]) {
  await nav(page, 'الرئيسية');
  await page.locator('button.card', { hasText: 'أرينا' }).click();
  await button(page, '+ ضيف للروم').click();
  for (const name of players) {
    await dialog(page).getByPlaceholder('اسم جديد').fill(name);
    await dialog(page).getByRole('button', { name: 'ضيف', exact: true }).click();
    await expect(chip(page, name)).toBeVisible();
  }
  await button(page, 'إقفل').click();
}

export async function acknowledge(page: Page, text: string) {
  await expect(dialog(page).getByRole('heading')).toHaveText(text);
  await button(page, 'تمام، قولتله').click();
}
