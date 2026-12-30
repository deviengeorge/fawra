import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';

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

/** Reads the code off the screen, as a camera would. */
async function scan(page: Page, png: Buffer) {
  const { data, width, height } = await page.evaluate(async (base64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const context = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
    context.drawImage(img, 0, 0);
    const pixels = context.getImageData(0, 0, img.width, img.height);
    return { data: Array.from(pixels.data), width: img.width, height: img.height };
  }, png.toString('base64'));
  return jsQR(new Uint8ClampedArray(data), width, height)?.data;
}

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

test('shows a code big enough to scan, on a small phone too', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const taken = { done: false };
  await server(page, taken);
  await page.goto(`/app/?lang=en&transfer=${id}`);
  await page.getByRole('button', { name: 'Take this session' }).click();
  taken.done = false;
  await page.getByRole('button', { name: 'Move to another phone' }).click();
  const code = page.getByRole('img', { name: 'QR code' });
  await expect(code.locator('svg')).toBeVisible();
  const box = (await code.locator('svg').boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(260);
  expect(box.height).toBeCloseTo(box.width, 0);
  await expect(page.getByRole('button', { name: 'Cancel the move' })).toBeInViewport();
  expect(await scan(page, await code.screenshot())).toMatch(new RegExp(`/app/\\?transfer=${id}$`));
});
