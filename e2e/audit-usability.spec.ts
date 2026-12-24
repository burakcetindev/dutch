import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { installPacks, endActive } from './audit-support';

test.beforeAll(async ({ request }) => {
  await installPacks(request);
  await endActive(request);
});
for (const width of [320, 768, 1440]) {
  test(`all screens fit at ${width}px in both appearances with accessible controls`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 1000 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const scheme of ['light', 'dark']) {
      await page.goto('/');
      if (scheme === 'dark')
        await page
          .getByRole('button', {
            name: width <= 800 ? 'Toggle appearance' : 'Dark appearance',
            exact: true,
          })
          .click();
      for (const path of [
        '/',
        '/vocabulary?search=fiets',
        '/practice',
        '/packs',
        '/progress',
        '/settings',
        '/about',
      ]) {
        await page.goto(path);
        await expect(page.locator('.loading-panel')).toHaveCount(0);
        await expect(page.locator('main')).toBeVisible();
        const bounds = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          width: innerWidth,
        }));
        expect(bounds.scroll, `${scheme} ${path}`).toBeLessThanOrEqual(bounds.width);
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();
        expect(result.violations, `${scheme} ${path}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
    await page.screenshot({
      path: `test-results/audit-${test.info().project.name}-${width}.png`,
      fullPage: true,
    });
  });
}
test('keyboard opens and dismisses a focus-trapped form, and reduced motion respects the device', async ({
  page,
  browserName,
}) => {
  // macOS WebKit follows Safari's Option+Tab navigation for links and buttons.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.loading-panel')).toHaveCount(0);
  await page.keyboard.press(tab);
  await expect(page.getByRole('link', { name: /Skip to/ })).toBeFocused();
  await page.keyboard.press('Enter');
  const animation = await page
    .locator('.fox-mascot')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe('none');
  const add = page.getByRole('button', { name: 'Add word', exact: true });
  await add.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel(/Dutch word/)).toBeFocused();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press(tab);
    // The browser toolbar is allowed; background page controls must remain inert.
    expect(
      await dialog.evaluate(
        (el) => document.activeElement === document.body || el.contains(document.activeElement),
      ),
    ).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(add).toBeFocused();
});
