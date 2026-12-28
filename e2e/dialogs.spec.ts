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

test('the back button closes a sheet and stays on the screen', async ({ page }) => {
  await button(page, 'عدّل').click();
  await expect(dialog(page)).toBeVisible();
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/app\/rooms$/);

  await startSession(page, ['علي']);
  await button(page, /· عدّل$/).click();
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/app\/session$/);
});

test('discarding a session from its sheet lands on home', async ({ page }) => {
  await startSession(page, ['علي']);
  await button(page, 'إلغاء القعدة').click();
  await button(page, 'امسح القعدة').click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText('إنتو في أنهي روم؟')).toBeVisible();
});

test('the live tab survives a reload and the back button from the check', async ({ page }) => {
  await startSession(page, ['علي']);
  await button(page, /^الطلبات/).click();
  await expect(page).toHaveURL(/tab=orders/);
  await page.reload();
  await expect(button(page, /^الطلبات/)).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'الحساب').click();
  await page.goBack();
  await expect(button(page, /^الطلبات/)).toHaveAttribute('aria-pressed', 'true');
});

test('a receipt error does not stick to the version that did draw', async ({ page }) => {
  await startSession(page, ['علي']);
  await chip(page, 'علي').click();
  await button(page, 'ابدأ سنجل').click();
  await button(page, 'تمام، قولتله').click();
  await at(page, 60);
  await button(page, 'الحساب').click();
  await button(page, 'وقّف العداد وحاسب').click();
  await button(page, 'تمام، قولتله').click();
  await page.locator('summary').click();
  await button(page, 'الإيصال').click();
  await expect(button(page, 'ابعت صورة')).toBeEnabled();

  await page.evaluate(() => {
    const draw = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (done) {
      HTMLCanvasElement.prototype.toBlob = draw; // fail once
      done(null);
    };
  });
  const failure = page.getByText('معرفناش نعمل الصورة. ابعتها رسالة.');
  await button(page, /بالتفاصيل/).click();
  await expect(failure).toBeVisible();
  await button(page, /بالتفاصيل/).click();
  await expect(failure).toHaveCount(0);
});

test('bringing back a deleted order still works after switching tabs', async ({ page }) => {
  await startSession(page, ['علي']);
  await button(page, /^الطلبات/).click();
  await button(page, /^بيبسي/).click();
  await dialog(page).getByRole('button', { name: /علي/ }).click();
  await button(page, 'تمام').click();
  await button(page, 'امسح الطلب').click();
  await button(page, /^الماتش/).click();
  await button(page, /^الطلبات/).click();
  await button(page, 'رجّع بيبسي اللي اتمسح').click();
  await expect(page.getByRole('listitem')).toContainText('بيبسي');
});
