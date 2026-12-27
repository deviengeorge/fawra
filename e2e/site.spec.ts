import { expect, test } from '@playwright/test';

test('landing is static, indexable and leads to the app', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('<h1');
  await page.goto('/');
  for (const selector of ['meta[name=description]', 'meta[property="og:image"]', 'link[rel=canonical]']) {
    await expect(page.locator(selector)).toHaveCount(1);
  }
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = schemas.flatMap((s) => JSON.parse(s)['@graph'].map((n: { '@type': string }) => n['@type']));
  expect(types).toEqual(expect.arrayContaining(['WebApplication', 'FAQPage', 'HowTo']));
  for (const path of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/og.png']) {
    expect((await request.get(path)).ok(), path).toBe(true);
  }
  // no sideways scroll on a phone
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: /افتح التطبيق/ }).first().click();
  await expect(page.getByRole('heading', { name: 'حساب الروم' })).toBeVisible();
});

test('app works offline, including a deep link', async ({ page, context }) => {
  await page.goto('/app/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.goto('/app/history');
  await expect(page.getByRole('heading', { name: 'السجل' })).toBeVisible();
});
