import { test, expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import { api } from './audit-support';

let id: string;
let name: string;
test.beforeEach(async ({ request }) => {
  id = randomUUID();
  name = `audit-${id}`;
  await api(request, '/api/vocabulary-db', {
    words: [{ id, dutch: name, english: 'original meaning', practice: ['Mijn eerste zin.'] }],
  });
});
test.afterEach(async ({ request }) => {
  await api(request, `/api/vocabulary-db?id=${id}`, undefined, 'DELETE');
});

test('favorites and pause survive reload and can be reversed', async ({ page }) => {
  await page.goto(`/vocabulary?search=${name}`);
  const card = page.locator('.word-card');
  await card.getByRole('button', { name: `Star ${name}`, exact: true }).click();
  await expect(card.getByRole('button', { name: `Unstar ${name}` })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await card.getByText('Details & practice', { exact: true }).click();
  await card.getByRole('button', { name: 'Pause in practice', exact: true }).click();
  await expect(card).toHaveClass(/is-paused/);
  await page.reload();
  await expect(card.getByRole('button', { name: `Unstar ${name}` })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(card).toHaveClass(/is-paused/);
  await card.getByText('Details & practice', { exact: true }).click();
  await card.getByRole('button', { name: 'Include in practice again' }).click();
  await expect(card).not.toHaveClass(/is-paused/);
  await card.getByRole('button', { name: `Unstar ${name}`, exact: true }).click();
  await expect(card.getByRole('button', { name: `Star ${name}`, exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('an open edit keeps its original version across background refresh and protects another edit', async ({
  page,
  request,
}) => {
  await page.goto(`/vocabulary?search=${name}`);
  const opener = page.getByRole('button', { name: `Edit ${name}`, exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/English meaning/).fill('my unsaved draft');
  await api(
    request,
    '/api/vocabulary-db',
    { id, updates: { english: 'saved in another tab' } },
    'PUT',
  );
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.word-meaning')).toHaveText('saved in another tab');
  await dialog.getByRole('button', { name: 'Save word', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText(/changed|updated|refresh/i);
  await expect(dialog.getByLabel(/English meaning/)).toHaveValue('my unsaved draft');
  const saved = (await api(request, `/api/vocabulary-db?paged=1&search=${name}`)).vocabulary[0];
  expect(saved.english).toBe('saved in another tab');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test('an open sentence draft cannot overwrite a refreshed record', async ({ page, request }) => {
  await page.goto(`/vocabulary?search=${name}`);
  const card = page.locator('.word-card');
  await card.getByText('Details & practice', { exact: true }).click();
  await card.getByRole('button', { name: 'Edit practice sentence 1', exact: true }).click();
  await card.getByLabel('Edit practice sentence', { exact: true }).fill('Mijn onopgeslagen zin.');
  await api(
    request,
    '/api/vocabulary-db',
    { id, updates: { english: 'another saved edit' } },
    'PUT',
  );
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(card.locator('.word-meaning')).toHaveText('another saved edit');
  await card.getByRole('button', { name: 'Save sentence', exact: true }).click();
  await expect(card.getByRole('alert')).toContainText(/changed|updated|refresh/i);
  await expect(card.getByLabel('Edit practice sentence', { exact: true })).toHaveValue(
    'Mijn onopgeslagen zin.',
  );
  expect(
    (await api(request, `/api/vocabulary-db?paged=1&search=${name}`)).vocabulary[0].practice,
  ).toEqual(['Mijn eerste zin.']);
});
