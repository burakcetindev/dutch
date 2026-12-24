import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { api, endActive, installPacks } from './audit-support';

async function deviceVoices(page: Page, offlineDutch: boolean) {
  await page.addInitScript((offline) => {
    const calls: { text: string; uri: string }[] = [];
    const engine = new EventTarget();
    Object.assign(engine, {
      getVoices: () => [
        {
          voiceURI: 'english',
          name: 'Local English',
          lang: 'en-US',
          default: true,
          localService: true,
        },
        {
          voiceURI: 'remote',
          name: 'Remote Dutch',
          lang: 'nl-NL',
          default: true,
          localService: false,
        },
        ...(offline
          ? [
              { voiceURI: 'dutch', name: 'Local Dutch', lang: 'nl-NL', localService: true },
              { voiceURI: 'flemish', name: 'Local Flemish', lang: 'nl-BE', localService: true },
            ]
          : []),
      ],
      speak: (utterance: SpeechSynthesisUtterance) => {
        calls.push({ text: utterance.text, uri: utterance.voice!.voiceURI });
        queueMicrotask(() => utterance.onend?.(new Event('end') as SpeechSynthesisEvent));
      },
      cancel: () => undefined,
    });
    Object.defineProperty(window, 'speechSynthesis', { value: engine });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, 'woordSpeechCalls', { value: calls });
  }, offlineDutch);
}

test.beforeAll(async ({ request }) => {
  await installPacks(request);
});

test('practice keeps a typed answer hidden, then plays its Dutch word and full sentence', async ({
  page,
  request,
}) => {
  await endActive(request);
  await deviceVoices(page, true);
  await page.setViewportSize({ width: 320, height: 900 });
  const session = await api(request, '/api/study', {
    action: 'start',
    requestId: randomUUID(),
    options: { mode: 'typing', ids: ['starter-sleutel'], size: 1, cram: true },
  });
  expect(session.question.pair).toBeUndefined();
  await page.goto(`/practice?session=${session.id}`);
  await expect(page.locator('.pronunciation-menu')).toHaveCount(0);
  await page.getByRole('textbox').fill('de sleutel');
  await page.getByRole('button', { name: 'Check answer' }).click();
  const menu = page.locator('.translation-reveal .pronunciation-menu');
  await menu.locator('summary').click();
  const voices = menu.getByLabel('Dutch device voice');
  await expect(voices.locator('option')).toHaveCount(2);
  await voices.selectOption('flemish');
  await menu.getByRole('button', { name: 'Listen to word' }).click();
  await menu.getByRole('button', { name: 'Listen to sentence' }).click();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, 'woordSpeechCalls')))
    .toEqual([
      { text: 'de sleutel', uri: 'flemish' },
      { text: 'Waar is de sleutel van de voordeur?', uri: 'flemish' },
    ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await menu.getByRole('button', { name: 'Listen to sentence' }).press('Escape');
  await expect(menu.locator('summary')).toBeFocused();
  await expect(menu.getByRole('button', { name: 'Listen to sentence' })).toHaveCount(0);
});

test('a remote-only voice cannot read the library example, but bundled audio still plays', async ({
  page,
}) => {
  await deviceVoices(page, false);
  await page.goto('/vocabulary?search=sleutel');
  const menu = page
    .locator('.word-card')
    .filter({ has: page.getByRole('heading', { name: 'de sleutel', exact: true }) })
    .locator('.pronunciation-menu');
  await menu.locator('summary').click();
  await expect(menu.getByRole('button', { name: 'Listen to sentence' })).toBeDisabled();
  await expect(menu.getByText('Enable a Dutch voice', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, 'woordSpeechCalls'))).toEqual([]);

  await page.goto('/vocabulary?search=de&sort=frequency');
  const entry = page
    .locator('.word-card')
    .filter({ has: page.getByRole('heading', { name: 'de', exact: true }) });
  await expect(entry).toBeVisible();
  await entry.locator('.pronunciation-menu summary').click();
  const recording = page.waitForResponse((response) =>
    response.url().endsWith('/audio/pronunciation-0001.ogg'),
  );
  await entry.getByRole('button', { name: 'Listen to word' }).click();
  expect((await recording).ok()).toBe(true);
});
