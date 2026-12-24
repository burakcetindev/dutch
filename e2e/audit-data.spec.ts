import { test, expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import { readFile } from 'fs/promises';
import { api, endActive, installPacks } from './audit-support';

test.beforeAll(async ({ request }) => {
  await installPacks(request);
});
test('settings retain custom goals and timezone aliases, then save every preference', async ({
  page,
  request,
}) => {
  const before = (await api(request, '/api/learning')).game.settings;
  try {
    await api(
      request,
      '/api/settings',
      { dailyGoal: 25, newPerDay: 7, timezone: 'Etc/UTC', sound: false },
      'PUT',
    );
    await page.goto('/settings');
    await expect(page.getByRole('combobox', { name: /^Daily goal/ })).toHaveValue('25');
    await expect(page.getByRole('combobox', { name: /^New words per day/ })).toHaveValue('7');
    await expect(page.getByRole('combobox', { name: /^Learning timezone/ })).toHaveValue('Etc/UTC');
    await page.getByRole('combobox', { name: /^Daily goal/ }).selectOption('15');
    await page.getByRole('combobox', { name: /^New words per day/ }).selectOption('5');
    await page
      .getByRole('combobox', { name: /^Learning timezone/ })
      .selectOption('Europe/Amsterdam');
    await page.getByLabel('Auto-play listening challenges').check();
    await page.getByRole('button', { name: 'Save preferences' }).click();
    await expect(page.getByText('Your learning preferences are saved.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Auto-play listening challenges')).toBeChecked();
    expect((await api(request, '/api/learning')).game.settings).toEqual({
      dailyGoal: 15,
      newPerDay: 5,
      timezone: 'Europe/Amsterdam',
      sound: true,
    });
    await page.getByRole('button', { name: 'Use my device’s timezone' }).click();
    const timezone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    await expect(page.getByRole('combobox', { name: /^Learning timezone/ })).toHaveValue(timezone);
  } finally {
    await api(request, '/api/settings', before, 'PUT');
  }
});

test('downloads, invalid selection, cancel and confirmed recovery work as a complete UI workflow', async ({
  page,
  request,
}) => {
  test.setTimeout(120000);
  await endActive(request);
  const id = randomUUID();
  const name = `audit-recovery-${id}`;
  await api(request, '/api/vocabulary-db', {
    words: [
      {
        id,
        dutch: name,
        english: 'before recovery',
        notes: 'A "quoted", multiline\nnote.',
        practice: ['Een eigen zin.'],
      },
    ],
  });
  const originalSettings = (await api(request, '/api/learning')).game.settings;
  try {
    await page.goto('/settings');
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: /^Download complete recovery file/ }).click();
    const file = await downloaded;
    expect(file.suggestedFilename()).toBe('woord-complete-recovery.json');
    const buffer = await readFile((await file.path())!);
    const snapshot = JSON.parse(buffer.toString());
    expect(snapshot.version).toBe(2);
    expect(snapshot.vocabulary.find((w: { id: string }) => w.id === id)).toMatchObject({
      english: 'before recovery',
      practice: ['Een eigen zin.'],
    });
    expect(snapshot.learning).toBeTruthy();
    const csvDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: /^Export word list as CSV/ }).click();
    const csv = await csvDownload;
    expect(csv.suggestedFilename()).toBe('woord-vocabulary.csv');
    expect(await readFile((await csv.path())!, 'utf8')).toContain(
      '"A ""quoted"", multiline\nnote."',
    );
    await page.getByRole('button', { name: /^Create recovery backup/ }).click();
    await expect(page.getByText(/^Backed up \d+ words/)).toBeVisible();
    await page.getByRole('link', { name: 'Word library', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search vocabulary' }).fill(name);
    await page.getByRole('button', { name: `Edit ${name}`, exact: true }).click();
    await page
      .getByRole('dialog')
      .getByLabel(/English meaning/)
      .fill('after snapshot');
    await page.getByRole('button', { name: 'Save word', exact: true }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await api(
      request,
      '/api/settings',
      { dailyGoal: originalSettings.dailyGoal === 15 ? 20 : 15 },
      'PUT',
    );
    await page.getByText('Restore a complete recovery backup', { exact: true }).click();
    const input = page.getByLabel('Choose complete recovery file', { exact: true });
    const valid = { name: 'my-snapshot.json', mimeType: 'application/json', buffer };
    await input.setInputFiles(valid);
    await expect(page.locator('.restore-preview')).toContainText('my-snapshot.json');
    await page.getByLabel('Type RESTORE to replace current data').fill('RESTORE');
    await expect(page.getByRole('button', { name: 'Restore this snapshot' })).toBeEnabled();
    await input.setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ invalid'),
    });
    await expect(page.locator('.data-tools').getByRole('alert')).toContainText('not valid JSON');
    await expect(page.locator('.restore-preview')).toHaveCount(0);
    await input.setInputFiles({
      name: 'empty.json',
      mimeType: 'application/json',
      buffer: Buffer.from('null'),
    });
    await expect(page.locator('.data-tools').getByRole('alert')).toContainText(
      'complete version 2 recovery file',
    );
    await expect(page.locator('.restore-preview')).toHaveCount(0);
    await input.setInputFiles(valid);
    await page.getByRole('button', { name: 'Cancel restore', exact: true }).click();
    await expect(page.locator('.restore-preview')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Choose recovery JSON' })).toBeFocused();
    expect(
      (await api(request, `/api/vocabulary-db?paged=1&search=${name}`)).vocabulary[0].english,
    ).toBe('after snapshot');
    await input.setInputFiles(valid);
    await expect(page.getByRole('button', { name: 'Restore this snapshot' })).toBeDisabled();
    await page.getByLabel('Type RESTORE to replace current data').fill('RESTORE');
    await page.getByRole('button', { name: 'Restore this snapshot' }).click();
    await expect(
      page.getByText('Recovery complete. Your saved collection and learning history are restored.'),
    ).toBeVisible();
    expect(
      (await api(request, `/api/vocabulary-db?paged=1&search=${name}`)).vocabulary[0].english,
    ).toBe('before recovery');
    expect((await api(request, '/api/learning')).game.settings).toEqual(originalSettings);
    await page.getByRole('link', { name: 'Word library', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search vocabulary' }).fill(name);
    await expect(page.locator('.word-card')).toHaveCount(1);
    await expect(page.locator('.word-meaning')).toHaveText('before recovery');
    await page.goto('/settings');
    await expect(page.getByRole('combobox', { name: /^Daily goal/ })).toHaveValue(
      String(originalSettings.dailyGoal),
    );
  } finally {
    await api(request, '/api/settings', originalSettings, 'PUT');
    await api(request, `/api/vocabulary-db?id=${id}`, undefined, 'DELETE');
  }
});
