import { expect, test, type Page } from '@playwright/test';

const id = '11111111-2222-3333-4444-555555555555';
const session = {
  id: 's1',
  room: { id: 'r', name: 'Blue Room', singlePrice: 40, multiPrice: 60, items: [] },
  players: [{ id: 'a', name: 'Ali' }],
  periods: [],
  orders: [],
  status: 'open',
  createdAt: 0,
  startedBy: 'Sara',
};

/** The preview server has no functions: answer for them. */
const server = (page: Page, taken: { done: boolean }) =>
  page.route('**/api/transfer**', async (route) => {
    const method = route.request().method();
    if (method === 'POST' && route.request().url().includes('?')) taken.done = true;
    else if (method === 'POST') return route.fulfill({ json: { id } });
    else if (taken.done) return route.fulfill({ status: 410, json: {} });
    return route.fulfill({ json: session });
  });

test('takes a session from a link', async ({ page }) => {
  await server(page, { done: false });
  await page.goto(`/app/?lang=en&transfer=${id}`);
  await expect(page.getByText('Started by Sara')).toBeVisible();
  await page.getByRole('button', { name: 'Take this session' }).click();
  await expect(page.getByRole('heading', { name: 'Blue Room' })).toBeVisible();
  await expect(page).toHaveURL(/\/app\/session$/);
});

test('drops the session here once the other phone has it', async ({ page }) => {
  const taken = { done: false };
  await server(page, taken);
  await page.goto(`/app/?lang=en&transfer=${id}`);
  await page.getByRole('button', { name: 'Take this session' }).click();
  taken.done = false;
  await page.getByRole('button', { name: 'Move to another phone' }).click();
  await expect(page.getByRole('button', { name: 'Send the link' })).toBeVisible();
  taken.done = true;
  await expect(page.getByText('now on the other phone')).toBeVisible({ timeout: 8000 });
});
