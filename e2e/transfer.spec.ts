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

/** A phone with its own open session, or none. */
const saved = (page: Page, sessions: object[], extra: object = {}) =>
  page.addInitScript(
    (json) => {
      if (!localStorage.getItem('ps-room')) localStorage.setItem('ps-room', json);
    },
    JSON.stringify({ version: 8, players: [], rooms: [], sessions, ...extra }),
  );
const sessionIds = (page: Page) =>
  page.evaluate(() =>
    (JSON.parse(localStorage.getItem('ps-room')!) as { sessions: { id: string }[] }).sessions.map((s) => s.id),
  );

test('cancelling a move keeps the session, and a reload mid-move shows the code again', async ({ page }) => {
  await saved(page, [session]);
  await server(page, { done: false });
  await page.goto('/app/session?lang=en');
  await page.getByRole('button', { name: 'Move to another phone' }).click();
  await expect(page.getByRole('img', { name: 'QR code' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Cancel the move' }).click();
  await expect(page.getByRole('img', { name: 'QR code' })).toBeHidden();
  expect(await sessionIds(page)).toEqual(['s1']);
});

test('cannot take a session while another is open', async ({ page }) => {
  await saved(page, [{ ...session, id: 'mine' }]);
  await server(page, { done: false });
  await page.goto(`/app/?lang=en&transfer=${id}`);
  await expect(page.getByText('Finish your open session first')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Take this session' })).toBeDisabled();
});

for (const [status, message] of [
  [404, 'The link expired or was cancelled'],
  [410, 'This session was already taken'],
] as const)
  test(`a ${status} link says why and takes nothing`, async ({ page }) => {
    await saved(page, []);
    await page.route('**/api/transfer**', (route) => route.fulfill({ status, json: {} }));
    await page.goto(`/app/?lang=en&transfer=${id}`);
    await expect(page.getByText(message)).toBeVisible();
    expect(await sessionIds(page)).toEqual([]);
  });

test('sending with no connection says so and keeps the session', async ({ page }) => {
  await saved(page, [session]);
  await page.route('**/api/transfer**', (route) => route.abort());
  await page.goto('/app/session?lang=en');
  await page.getByRole('button', { name: 'Move to another phone' }).click();
  await expect(page.getByText('moving needs internet')).toBeVisible();
  expect(await sessionIds(page)).toEqual(['s1']);
});

test('a pasted link opens the session, and other text is refused', async ({ page }) => {
  await server(page, { done: false });
  await page.goto('/app/?lang=en');
  await page.getByRole('button', { name: 'Receive a session by link' }).click();
  await page.getByLabel('Link', { exact: true }).fill('hello');
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.getByText('That is not a session link')).toBeVisible();
  await page.getByLabel('Link', { exact: true }).fill(`look https://fowra.vercel.app/app/?transfer=${id}`);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Take this session' })).toBeVisible();
});

test('the name from settings is shown on a new session', async ({ page }) => {
  await saved(page, [], { rooms: [session.room] });
  await page.goto('/app/settings?lang=en');
  await page.getByLabel('Your name').fill('Mona');
  await page.locator('form', { hasText: 'Your name' }).getByRole('button', { name: 'Save' }).click();
  await page.goto('/app/');
  await page.getByRole('button', { name: /Blue Room/ }).click();
  await expect(page.getByText('Started by Mona')).toBeVisible();
});
