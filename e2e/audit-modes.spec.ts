import { test, expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import { api, endActive, installPacks } from './audit-support';
const modes = [
  ['mixed', 'Mix it up'],
  ['choice', 'Pick the word'],
  ['typing', 'Write it out'],
  ['article', 'De or het?'],
  ['cloze', 'Fill the gap'],
  ['meaning', 'Find the meaning'],
  ['order', 'Build a sentence'],
  ['listening', 'Listen closely'],
] as const;
test.beforeAll(async ({ request }) => {
  await installPacks(request);
});
test.beforeEach(async ({ request }) => {
  await endActive(request);
});
test.afterAll(async ({ request }) => {
  await endActive(request);
});
for (const [mode, title] of modes)
  test(`${mode}: starts from the chooser and saves correct feedback and results`, async ({
    page,
    request,
  }) => {
    const id = mode === 'listening' ? 'lexicon-de' : 'starter-fiets';
    await page.goto(`/practice?word=${id}`);
    await page.getByRole('button', { name: new RegExp(title.replace(/[?]/g, '\\?')) }).click();
    await expect(
      page.getByRole('button', { name: new RegExp(title.replace(/[?]/g, '\\?')) }),
    ).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Begin adventure', exact: true }).click();
    await expect(page.locator('.challenge-card')).toBeVisible();
    await page.reload();
    const sessionId = new URL(page.url()).searchParams.get('session');
    const { question } = await api(request, `/api/study?id=${sessionId}`);
    expect(question.pair).toBeUndefined();
    if (question.kind === 'recall') {
      await page.getByRole('button', { name: 'Reveal answer', exact: true }).click();
      await page.getByRole('button', { name: /3 · Got it/ }).click();
    } else if (question.kind === 'choice')
      await page.locator('.choice-grid button').filter({ hasText: 'de fiets' }).click();
    else if (question.kind === 'meaning')
      await page.locator('.choice-grid button').filter({ hasText: 'bicycle' }).click();
    else if (question.kind === 'order') {
      expect(question.answer).toBeUndefined();
      const bank = page.getByRole('group', { name: 'Available words' });
      for (const tile of 'Ik ga met de fiets naar mijn werk.'.split(' ')) {
        await bank
          .getByRole('button', { name: tile, exact: true })
          .and(bank.locator('button[aria-disabled="false"]:enabled'))
          .first()
          .click();
      }
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    } else if (question.kind === 'article')
      await page.getByRole('button', { name: 'A de', exact: true }).click();
    else {
      const label = question.kind === 'typing' ? 'de fiets' : mode === 'listening' ? 'de' : 'fiets';
      if (mode === 'listening') {
        const audioResponse = page.waitForResponse((r) =>
          r.url().includes('/audio/pronunciation-0001.ogg'),
        );
        await page.getByRole('button', { name: 'Play Dutch pronunciation' }).click();
        expect((await audioResponse).ok()).toBe(true);
      }
      await page.getByRole('textbox').fill(label);
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    }
    await expect(page.locator('.answer-feedback')).toContainText('You’ve got it!');
    if (mode !== 'listening') {
      await expect(page.locator('.translation-pair [lang="nl"] mark')).toHaveText('de fiets');
      await expect(page.locator('.translation-pair > [lang="en"] mark')).toHaveText('bicycle');
      await expect(page.locator('.translation-example p[lang="nl"] mark')).toHaveText(/fiets/i);
    }
    await page.getByRole('button', { name: 'See your results' }).click();
    await expect(page.locator('.session-complete')).toContainText('100%');
    expect(await api(request, `/api/study?id=${sessionId}`)).toMatchObject({
      status: 'complete',
      correct: 1,
      total: 1,
    });
  });
for (const grade of ['Again', 'Hard', 'Got it', 'Easy'])
  test(`recall: ${grade} is revealed, recorded and survives reload`, async ({ page, request }) => {
    await page.goto('/practice?word=starter-fiets&mode=recall');
    await page.getByRole('combobox', { name: 'Direction', exact: true }).selectOption('en-nl');
    await page.getByRole('button', { name: 'Begin adventure', exact: true }).click();
    await expect(page.locator('.recall-answer')).toHaveCount(0);
    await page.getByRole('button', { name: 'Reveal answer', exact: true }).click();
    await expect(page.locator('.recall-answer h3')).toHaveText('de fiets');
    await page.reload();
    await expect(page.locator('.recall-answer h3')).toHaveText('de fiets');
    await page.getByRole('button', { name: new RegExp(`· ${grade}`) }).click();
    await expect(page.locator('.answer-feedback')).toContainText(
      grade === 'Again' ? 'A useful one' : 'You’ve got it!',
    );
    await page.getByRole('button', { name: 'See your results' }).click();
    const sessionId = new URL(page.url()).searchParams.get('session');
    expect(await api(request, `/api/study?id=${sessionId}`)).toMatchObject({
      status: 'complete',
      correct: grade === 'Again' ? 0 : 1,
    });
  });
test('reviews-only empty selection offers free practice instead of an API error', async ({
  page,
  request,
}) => {
  const before = (await api(request, '/api/learning')).game.settings;
  const id = randomUUID();
  await api(request, '/api/vocabulary-db', {
    words: [{ id, dutch: `audit-${id}`, english: 'an audit word', progress: 'new' }],
  });
  try {
    await api(request, '/api/settings', { newPerDay: 0 }, 'PUT');
    await page.goto(`/practice?word=${id}`);
    await page.getByLabel('Free practice').uncheck();
    await page.getByRole('button', { name: 'Begin adventure', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'You’re caught up for this selection.' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Switch to free practice' }).click();
    await expect(page.getByLabel('Free practice')).toBeChecked();
    await page.getByRole('button', { name: 'Begin adventure', exact: true }).click();
    await expect(page.locator('.challenge-card')).toBeVisible();
  } finally {
    await endActive(request);
    await api(request, '/api/settings', before, 'PUT');
    await api(request, `/api/vocabulary-db?id=${id}`, undefined, 'DELETE');
  }
});
