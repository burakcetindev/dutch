import { test, expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import { api, endActive } from './audit-support';

test.beforeEach(async ({ request }) => {
  await endActive(request);
});
test.afterEach(async ({ request }) => {
  await endActive(request);
});

test('retrying a lost answer response preserves the answer and awards progress exactly once', async ({
  page,
  request,
}) => {
  const id = randomUUID();
  const name = `audit-retry-${id}`;
  await api(request, '/api/vocabulary-db', {
    words: [{ id, dutch: name, english: 'a retry test' }],
  });
  try {
    const before = (await api(request, '/api/learning')).game;
    await page.goto(`/practice?word=${id}&mode=typing`);
    await page.getByRole('button', { name: 'Begin adventure', exact: true }).click();
    await expect(page.locator('.challenge-card')).toBeVisible();
    let dropped = false;
    await page.route('**/api/study', async (route) => {
      const body = route.request().postDataJSON();
      if (body?.action !== 'answer' || dropped) return route.continue();
      dropped = true;
      const response = await route.fetch();
      expect(response.ok()).toBe(true);
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Connection interrupted. Please retry saving.' }),
      });
    });
    await page.getByRole('textbox').fill(name);
    await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    await expect(page.locator('.study-player').getByRole('alert')).toContainText(
      'Connection interrupted',
    );
    await expect(page.getByRole('textbox')).toHaveValue(name);
    const committed = (await api(request, '/api/learning')).game;
    expect(committed.reviews).toBe(before.reviews + 1);
    await page.getByRole('button', { name: 'Retry saving this answer' }).click();
    await expect(page.locator('.answer-feedback')).toContainText('You’ve got it!');
    const retried = (await api(request, '/api/learning')).game;
    expect(retried.reviews).toBe(committed.reviews);
    expect(retried.xp).toBe(committed.xp);
    await page.getByRole('button', { name: 'See your results' }).click();
    await expect(page.locator('.session-complete')).toContainText('100%');
    await page.reload();
    await expect(page.locator('.session-complete')).toContainText('100%');
  } finally {
    await api(request, `/api/vocabulary-db?id=${id}`, undefined, 'DELETE');
  }
});

test('a completed quest updates missions, stamp, badges and the word history across reloads', async ({
  page,
  request,
}) => {
  const ids = Array.from({ length: 5 }, () => randomUUID());
  const words = ids.map((id) => ({
    id,
    dutch: `audit-mission-${id}`,
    english: 'a mission word',
    article: 'de',
    pos: 'noun',
  }));
  const before = (await api(request, '/api/learning')).game.settings;
  await api(request, '/api/vocabulary-db', { words });
  await api(request, '/api/settings', { dailyGoal: 5 }, 'PUT');
  try {
    const session = await api(request, '/api/study', {
      action: 'start',
      requestId: randomUUID(),
      options: { mode: 'article', ids, size: 5, cram: true },
    });
    expect(session.total).toBe(5);
    await page.goto(`/practice?session=${session.id}`);
    for (let i = 0; i < 5; i++) {
      await expect(page.locator('.session-topline strong')).toHaveText(`${i + 1} of 5`);
      await page.getByRole('button', { name: 'A de', exact: true }).click();
      await expect(page.locator('.answer-feedback')).toContainText('You’ve got it!');
      await page.getByRole('button', { name: /Next challenge|See your results/ }).click();
    }
    await expect(page.locator('.session-complete')).toContainText('100%');
    await page.getByRole('link', { name: 'Adventure', exact: true }).click();
    for (const [name, target] of [
      ['A five-word warm-up', 5],
      ['Three little wins', 3],
      ['An article adventure', 3],
    ] as const)
      await expect(page.getByRole('progressbar', { name, exact: true })).toHaveAttribute(
        'value',
        String(target),
      );
    await page.getByRole('button', { name: 'Reveal your stamp', exact: true }).click();
    await expect(page.locator('.stamp-reveal')).toContainText('Vandaag geleerd');
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Your progress', exact: true })
      .click();
    await expect(
      page.locator('.achievement-card.earned').filter({ hasText: 'First spark' }),
    ).toBeVisible();
    await expect(page.locator('.word-history-grid')).toContainText(words[4].dutch);
    const saved = (await api(request, '/api/learning')).game;
    await page.reload();
    await expect(page.locator('.word-history-grid')).toContainText(words[4].dutch);
    expect((await api(request, '/api/learning')).game.reviews).toBe(saved.reviews);
    const card = page.locator('.word-history-card').filter({ hasText: words[4].dutch });
    await expect(card).toContainText('Building');
    await card.getByText('Recent attempts').click();
    await expect(card.locator('ol')).toContainText('Article');
    await card.getByRole('link').click();
    await expect(page).toHaveURL(`/practice?word=${words[4].id}`);
  } finally {
    await endActive(request);
    await api(request, '/api/settings', before, 'PUT');
    for (const id of ids) await api(request, `/api/vocabulary-db?id=${id}`, undefined, 'DELETE');
  }
});
