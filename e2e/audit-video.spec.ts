import { test, expect } from '@playwright/test';
import { installPacks } from './audit-support';

test('video examples open in place and switch from YouGlish to an Easy Dutch clip', async ({
  page,
  request,
}) => {
  await installPacks(request);
  await page.setViewportSize({ width: 320, height: 900 });
  let loads = 0;
  await page.route(/https:\/\/(youglish\.com|www\.youtube-nocookie\.com)\//, async (route) => {
    loads++;
    await route.fulfill({
      contentType: 'text/html',
      body: '<title>Video provider</title><p>Embedded video</p>',
    });
  });
  await page.goto('/vocabulary?search=sleutel');
  const card = page
    .locator('.word-card')
    .filter({ has: page.getByRole('heading', { name: 'de sleutel', exact: true }) });
  const button = card.getByRole('button', { name: 'Watch real Dutch' });
  await expect(button).toBeVisible();
  expect(loads).toBe(0);
  const original = page.url();
  await button.click();
  const dialog = page.getByRole('dialog', { name: 'Dutch in real life' });
  await expect(dialog.frameLocator('iframe').getByText('Embedded video')).toBeVisible();
  await expect(dialog.locator('iframe')).toHaveAttribute(
    'src',
    /youglish\.com\/pronounce\/sleutel\/dutch/,
  );
  await dialog.getByRole('button', { name: 'Easy Dutch · Café' }).click();
  await expect(dialog.locator('iframe')).toHaveAttribute(
    'src',
    /youtube-nocookie\.com\/embed\/IZhv43hKpdc/,
  );
  await expect(dialog.frameLocator('iframe').getByText('Embedded video')).toBeVisible();
  expect(page.url()).toBe(original);
  expect(page.context().pages()).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(button).toBeFocused();
});
