import { test, expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import AxeBuilder from '@axe-core/playwright';

const prefix = `zz-e2e-${randomUUID()}`;
const starter = JSON.parse(readFileSync('public/data/starter.json', 'utf8')).vocabulary;
test.beforeAll(async ({ request }) => {
  const response = await request.post('/api/vocabulary-db', { data: { words: starter } });
  expect(response.ok()).toBe(true);
});
test.afterAll(async ({ request }) => {
  const { vocabulary } = await (await request.get('/api/vocabulary-db')).json();
  for (const word of vocabulary.filter((w: { dutch: string }) => w.dutch.startsWith(prefix))) {
    await request.delete(`/api/vocabulary-db?id=${encodeURIComponent(word.id)}`);
  }
});

test('overview, navigation, URL filters, pagination, and browser back work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Your next Dutch adventure/ })).toBeVisible();
  await page.getByRole('link', { name: 'Word library', exact: true }).click();
  await expect(page.locator('.word-card')).toHaveCount(24);
  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText('Page 2 of')).toBeVisible();
  await page
    .getByRole('searchbox', { name: 'Search vocabulary' })
    .pressSequentially('fiets', { delay: 30 });
  await expect(page).toHaveURL(/search=fiets/);
  await expect(page.locator('.word-card').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'de fiets', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Adventure', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3001/');
  await page.goBack();
  await expect(page.getByRole('searchbox', { name: 'Search vocabulary' })).toHaveValue('fiets');
  expect(errors).toEqual([]);
});

test('rapid search retains every character on a throttled browser', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('/vocabulary');
  await expect(page.locator('.word-card').first()).toBeVisible();
  const input = page.getByRole('searchbox', { name: 'Search vocabulary' });
  for (const value of ['fiets', 'goedemorgen', 'aandacht', 'gezellig']) {
    await input.fill('');
    await input.pressSequentially(value, { delay: 5 });
    await expect(input).toHaveValue(value);
    await expect(page).toHaveURL(new RegExp(`search=${value}`));
  }
  await page.goBack();
  await cdp.detach();
});

test('add, edit, notes, practice sentence and progress persist after reload', async ({
  page,
  request,
}) => {
  const name = `${prefix}-word`;
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Add word', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Add word', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/Dutch word/).fill(name);
  await dialog.getByLabel(/English meaning/).fill('a saved meaning');
  await dialog.getByLabel('Categories').fill('Test topic');
  await dialog.getByLabel('Dutch example').fill('Dit is een voorbeeld.');
  await dialog.getByLabel('English example').fill('This is an example.');
  await dialog.getByText('Grammar & personal notes').click();
  await dialog.getByLabel('Notes', { exact: true }).fill('A personal note with "quotes".');
  await dialog.getByRole('button', { name: 'Save word' }).click();
  await expect(dialog).not.toBeVisible();
  await page.goto(`/vocabulary?search=${name}`);
  const card = page.locator('.word-card');
  await expect(card).toHaveCount(1);
  await card.getByLabel(`Edit ${name}`, { exact: true }).click();
  await page
    .getByRole('dialog')
    .getByLabel(/English meaning/)
    .fill('edited meaning');
  await page.getByRole('button', { name: 'Save word' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await card.getByText('Details & practice').click();
  await card.getByLabel('Write your own sentence').fill('Mijn eigen zin, met een komma.');
  await card.getByRole('button', { name: 'Add sentence' }).click();
  await expect(card.getByText('Mijn eigen zin, met een komma.')).toBeVisible();
  await card.getByLabel('Edit practice sentence 1', { exact: true }).click();
  await card
    .getByLabel('Edit practice sentence', { exact: true })
    .fill('Een verbeterde eigen zin.');
  await card.getByRole('button', { name: 'Save sentence' }).click();
  await expect(card.getByText('Een verbeterde eigen zin.')).toBeVisible();
  await card.getByLabel(`Progress for ${name}`).selectOption('mastered');
  await expect(card.getByLabel(`Progress for ${name}`)).toHaveValue('mastered');
  await page.reload();
  await expect(card.getByText('edited meaning', { exact: true })).toBeVisible();
  await expect(card.getByLabel(`Progress for ${name}`)).toHaveValue('mastered');
  const { vocabulary } = await (await request.get('/api/vocabulary-db')).json();
  const saved = vocabulary.find((w: { dutch: string }) => w.dutch === name);
  expect(saved).toMatchObject({
    notes: 'A personal note with "quotes".',
    progress: 'mastered',
    practice: ['Een verbeterde eigen zin.'],
  });
  expect(saved.lastReviewed).toBeTruthy();
  page.once('dialog', (dialog) => dialog.accept());
  await card.getByLabel(`Delete ${name}`, { exact: true }).click();
  await expect(card).toHaveCount(0);
});

test('a rejected duplicate edit keeps the form and unsaved content available', async ({
  page,
  request,
}) => {
  const name = `${prefix}-conflict`;
  const response = await request.post('/api/vocabulary-db', {
    data: { words: [{ dutch: name, english: 'conflict test' }] },
  });
  expect(response.ok()).toBe(true);
  await page.goto(`/vocabulary?search=${name}`);
  await page.getByLabel(`Edit ${name}`, { exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/Dutch word/).fill('fiets');
  await dialog.getByRole('button', { name: 'Save word' }).click();
  await expect(dialog.getByRole('alert')).toContainText('already exists');
  await expect(dialog.getByLabel(/Dutch word/)).toHaveValue('fiets');
  await expect(page.locator('.word-card h2[lang]')).toHaveText(name);
});

test('active recall hides the answer and schedules an idempotent review', async ({
  page,
  request,
}) => {
  const name = `${prefix}-recall`;
  const response = await request.post('/api/vocabulary-db', {
    data: {
      words: [
        {
          dutch: name,
          english: 'hidden translation',
          progress: 'learning',
          nextReview: '2000-01-01T00:00:00Z',
        },
      ],
    },
  });
  expect(response.ok()).toBe(true);
  await page.goto('/practice');
  await page.getByRole('button', { name: /Memory cards/ }).click();
  await page.getByRole('button', { name: 'Begin adventure' }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await expect(page.getByText('hidden translation', { exact: true })).not.toBeVisible();
  await page.getByRole('button', { name: /Reveal answer/ }).click();
  await expect(page.getByText('hidden translation', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /3 · Got it/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'A little stronger' })).toBeVisible();
  await page.getByRole('button', { name: /Next challenge|See your results/ }).click();
  const { vocabulary } = await (await request.get('/api/vocabulary-db')).json();
  expect(vocabulary.find((w: { dutch: string }) => w.dutch === name)).toMatchObject({
    reviewCount: 1,
    progress: 'learning',
  });
  await page.getByRole('button', { name: 'End session', exact: true }).click();
});

test('imports Excel, CSV and JSON through the UI without losing punctuation', async ({
  page,
  request,
}) => {
  await page.goto('/settings');
  await expect(page.getByRole('button', { name: /^Import vocabulary CSV/ })).toBeEnabled();
  const input = page.getByLabel('Import vocabulary file', { exact: true });
  await input.setInputFiles('__tests__/fixtures/vocabulary.xlsx');
  await expect(page.getByText(/1 added/)).toBeVisible();
  await input.setInputFiles({
    name: 'words.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`Dutch,English,Notes\n${prefix}-csv,"quoted, meaning","A ""quoted"" note"`),
  });
  await expect(page.getByText(/1 added/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Import vocabulary CSV/ })).toBeEnabled();
  await input.setInputFiles({
    name: 'words.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify([
        {
          dutch: `${prefix}-json`,
          english: 'JSON meaning',
          grammar: { past: 'was' },
          notes: 'original\nline two',
        },
      ]),
    ),
  });
  await expect(page.getByRole('button', { name: /^Import vocabulary CSV/ })).toBeEnabled();
  const { vocabulary } = await (await request.get('/api/vocabulary-db')).json();
  expect(vocabulary.find((w: { dutch: string }) => w.dutch === `${prefix}-csv`)).toMatchObject({
    notes: 'A "quoted" note',
    english: 'quoted, meaning',
  });
  expect(vocabulary.find((w: { dutch: string }) => w.dutch === `${prefix}-json`)).toMatchObject({
    notes: 'original\nline two',
    grammar: { past: 'was' },
  });
});

test('API rejects invalid writes, stale versions, and cross-site changes', async ({ request }) => {
  const invalid = await request.post('/api/vocabulary-db', {
    data: { words: [{ dutch: ' ', english: 'blank' }] },
  });
  expect(invalid.status()).toBe(400);
  const crossSite = await request.post('/api/vocabulary-db', {
    headers: { Origin: 'https://unrelated.example' },
    data: { words: starter.slice(0, 1) },
  });
  expect(crossSite.status()).toBe(403);
  const hostile = await request.get('/api/vocabulary-db', {
    headers: { Host: 'rebound.example:3001' },
  });
  expect(hostile.status()).toBe(403);
  const { vocabulary } = await (await request.get('/api/vocabulary-db')).json();
  const word = vocabulary.find((w: { id: string }) => w.id === 'starter-fiets');
  const stale = await request.put('/api/vocabulary-db', {
    data: {
      id: word.id,
      updates: { notes: 'stale' },
      expectedUpdatedAt: '2000-01-01T00:00:00.000Z',
    },
  });
  expect(stale.status()).toBe(409);
  const fakeContact = await request.post('/api/contact', { data: { message: 'not sent' } });
  expect(fakeContact.status()).toBe(501);
  const backup = await request.post('/api/save-state', { data: {} });
  expect(backup.ok()).toBe(true);
  expect((await backup.json()).backupFiles).toHaveLength(2);
});

test('desktop and mobile pages have no overflow or serious accessibility violations', async ({
  page,
}) => {
  test.setTimeout(120000);
  for (const viewport of [
    { width: 1440, height: 1100 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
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
      const overflow = await page.evaluate(() => ({
        width: window.innerWidth,
        scroll: document.documentElement.scrollWidth,
        elements: [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
          .map((el) => ({ tag: el.tagName, class: el.className }))
          .slice(0, 10),
      }));
      expect(overflow.scroll, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.width);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    }
  }
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle appearance' }).click();
  await expect(page.locator('html')).toHaveClass('dark');
  await page.reload();
  await expect(page.locator('html')).toHaveClass('dark');
  const dark = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(dark.violations).toEqual([]);
});

test('captures the refreshed overview for review', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/');
  await expect(page.locator('.loading-panel')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/overview.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
});
