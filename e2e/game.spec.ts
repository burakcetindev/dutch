import { test, expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import AxeBuilder from '@axe-core/playwright';
const category = `Browser quest ${randomUUID()}`;
const id = `browser-game-${randomUUID()}`;
test.beforeAll(async ({ request }) => {
  for (const pack of ['starter', 'lexicon', 'situations'])
    expect((await request.post('/api/packs', { data: { id: pack } })).ok()).toBe(true);
  expect(
    (
      await request.post('/api/vocabulary-db', {
        data: {
          words: [
            {
              id,
              dutch: category.toLowerCase(),
              english: 'a test bicycle',
              pos: 'noun',
              article: 'de',
              categories: [category],
              example: { nl: `Ik zie ${category.toLowerCase()}.`, en: 'I see a bicycle.' },
            },
          ],
        },
      })
    ).ok(),
  ).toBe(true);
});
test.beforeEach(async ({ request }) => {
  const { game } = await (await request.get('/api/learning')).json();
  if (game.activeSession)
    await request.post('/api/study', { data: { action: 'abandon', id: game.activeSession.id } });
});
test.afterAll(async ({ request }) => {
  const { game } = await (await request.get('/api/learning')).json();
  if (game.activeSession)
    await request.post('/api/study', { data: { action: 'abandon', id: game.activeSession.id } });
  await request.delete(`/api/vocabulary-db?id=${id}`);
});
test('public packs install idempotently and the large collection stays paged', async ({
  request,
}) => {
  const installed = await (await request.post('/api/packs', { data: { id: 'lexicon' } })).json();
  expect(installed).toMatchObject({ inserted: 0, updated: 0, installed: true });
  const list = await (await request.get('/api/vocabulary-db?paged=1&pageSize=24')).json();
  expect(list.total).toBeGreaterThanOrEqual(4000);
  expect(list.vocabulary).toHaveLength(24);
  const summary = await (await request.get('/api/learning')).text();
  expect(Buffer.byteLength(summary)).toBeLessThan(30000);
});
test('typing provides correction, preserves the current session on reload, and completes a game', async ({
  page,
  request,
}) => {
  const session = await (
    await request.post('/api/study', {
      data: {
        action: 'start',
        requestId: randomUUID(),
        options: { mode: 'typing', size: 1, category, cram: true },
      },
    })
  ).json();
  await page.goto(`/practice?session=${session.id}`);
  await expect(page.getByRole('heading', { name: 'a test bicycle', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Your Dutch answer')).toBeVisible();
  await page.getByLabel('Your Dutch answer').fill('het verkeerde antwoord');
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.locator('.answer-feedback')).toContainText('A useful one to remember.');
  await expect(page.locator('.correct-answer')).toHaveText(`de ${category.toLowerCase()}`);
  await page.getByRole('button', { name: 'See your results' }).click();
  await expect(page.getByRole('heading', { name: 'Look at you, showing up.' })).toBeVisible();
  await expect(page.getByRole('link', { name: /tricky words/ })).toBeVisible();
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations).toEqual([]);
});
test('article challenges give instant feedback and preserve game progress across navigation', async ({
  page,
  request,
}) => {
  const session = await (
    await request.post('/api/study', {
      data: {
        action: 'start',
        requestId: randomUUID(),
        options: { mode: 'article', size: 1, category, cram: true },
      },
    })
  ).json();
  await page.goto(`/practice?session=${session.id}`);
  await page.getByRole('button', { name: 'A de', exact: true }).click();
  await expect(page.locator('.answer-feedback')).toContainText('You’ve got it!');
  await page.getByRole('button', { name: 'See your results' }).click();
  await expect(page.getByRole('heading', { name: 'A clean sweep. Lekker bezig!' })).toBeVisible();
  await page.goto('/progress');
  await expect(page.getByText('First spark', { exact: true })).toBeVisible();
});
test('recorded listening is explicit, and the original source is visible in word details', async ({
  page,
  request,
}) => {
  const session = await (
    await request.post('/api/study', {
      data: {
        action: 'start',
        requestId: randomUUID(),
        options: { mode: 'listening', size: 1, cram: true },
      },
    })
  ).json();
  expect(session.question.audio.sourceUrl).toContain('commons.wikimedia.org');
  let external = 0;
  page.on('request', (req) => {
    if (req.url().includes('upload.wikimedia.org')) external++;
  });
  await page.goto(`/practice?session=${session.id}`);
  await expect(page.getByRole('button', { name: 'Play Dutch pronunciation' })).toBeVisible();
  expect(external).toBe(0);
});
test('mobile controls fit, geometry is aligned, and reduced motion disables decoration', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('.stat-card')).toHaveCount(4);
  const cards = await page.locator('.stat-card').evaluateAll((nodes) =>
    nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return { width: box.width, height: box.height, top: box.top };
    }),
  );
  expect(
    Math.max(...cards.map((c) => c.height)) - Math.min(...cards.map((c) => c.height)),
  ).toBeLessThan(1);
  expect(Math.max(...cards.map((c) => c.top)) - Math.min(...cards.map((c) => c.top))).toBeLessThan(
    1,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const animation = await page
    .locator('.fox-mascot')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe('none');
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/practice');
    const bounds = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      width: innerWidth,
    }));
    expect(bounds.scroll).toBeLessThanOrEqual(bounds.width);
  }
});
test('the level passport opens practical lessons and memory cards retain translated context', async ({
  page,
  request,
}) => {
  await page.goto('/vocabulary');
  await page.getByRole('link', { name: 'Explore B2 words', exact: true }).click();
  await expect(page).toHaveURL(/practical=true&level=B2/);
  const card = page.locator('.word-card').first();
  await expect(card.locator('.situation-caption small')).toHaveText('B2 lesson');
  await expect(card.locator('.situation-example .example-translation')).toBeVisible();
  const translation = await card.locator('.example-translation').textContent();
  await card.getByRole('button', { name: 'Try from memory' }).click();
  await expect(card.getByText('Can you say this in Dutch?')).toBeVisible();
  await expect(card.locator('.situation-example p')).toHaveText(translation!);
  await card.getByRole('button', { name: 'Reveal Dutch' }).click();
  await card.getByText('A little memory cue').click();
  await expect(card.locator('.memory-cue p')).toBeVisible();
  await card.getByRole('link', { name: 'Practise this word' }).click();
  await page.getByRole('button', { name: 'Begin adventure' }).click();
  await expect(page.locator('.challenge-card')).toBeVisible();
  const { game } = await (await request.get('/api/learning')).json();
  await expect(page.locator('.combo-meter')).toContainText('Build your rhythm');
  await page.reload();
  await expect(page.locator('.challenge-card')).toBeVisible();
  expect(game.activeSession.total).toBe(1);
});
test('editing a lesson example saves a personal version on the main word card', async ({
  page,
  request,
}) => {
  const usage = {
    edition: 2,
    level: 'A2',
    meaning: 'a test bicycle',
    situation: 'Your own situation',
    example: { nl: 'Dit is mijn fiets.', en: 'This is my bicycle.' },
    cue: 'Remember the whole sentence.',
  };
  expect((await request.put('/api/vocabulary-db', { data: { id, updates: { usage } } })).ok()).toBe(
    true,
  );
  await page.goto(`/vocabulary?search=${encodeURIComponent(category.toLowerCase())}`);
  const card = page.locator('.word-card').first();
  await card.getByLabel(`Edit ${category.toLowerCase()}`, { exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByRole('textbox', { name: 'Dutch example', exact: true })
    .fill('Morgen fiets ik naar mijn werk.');
  await dialog
    .getByRole('textbox', { name: 'English example', exact: true })
    .fill('Tomorrow I cycle to work.');
  await dialog.getByRole('button', { name: 'Save word' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(card.locator('.situation-example')).toContainText('Morgen fiets ik naar mijn werk.');
  await page.reload();
  await expect(card.locator('.example-translation')).toHaveText('Tomorrow I cycle to work.');
});
test('expired and malformed quest links offer recovery without losing saved progress', async ({
  page,
  request,
}) => {
  const before = await (await request.get('/api/learning')).json();
  for (const session of [randomUUID(), 'broken-link']) {
    await page.goto(`/practice?session=${session}`);
    await expect(
      page.getByRole('heading', { name: 'Let’s get your adventure back.' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Choose another adventure', exact: true }).click();
    await expect(page).toHaveURL('http://127.0.0.1:3001/practice');
    await expect(page.getByRole('button', { name: 'Begin adventure' })).toBeVisible();
  }
  const after = await (await request.get('/api/learning')).json();
  expect(after.game.xp).toBe(before.game.xp);
  expect(after.game.reviews).toBe(before.game.reviews);
});
test('a complete mixed quest keeps typed answers and advances every game step', async ({
  page,
  request,
}) => {
  const session = await (
    await request.post('/api/study', {
      data: {
        action: 'start',
        requestId: randomUUID(),
        options: {
          mode: 'mixed',
          size: 10,
          cram: true,
        },
      },
    })
  ).json();
  expect(session.total).toBe(10);
  await page.goto(`/practice?session=${session.id}`);
  for (let position = 0; position < session.total; position++) {
    await expect(page.locator('.session-topline strong')).toHaveText(
      `${position + 1} of ${session.total}`,
    );
    if (await page.locator('.choice-grid button').count())
      await page.locator('.choice-grid button').first().click();
    else if (await page.getByRole('group', { name: 'Available words' }).count()) {
      const tiles = page
        .getByRole('group', { name: 'Available words' })
        .locator('button[aria-disabled="false"]:enabled');
      while (await tiles.count()) await tiles.first().click();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    } else if (await page.getByRole('button', { name: 'Reveal answer', exact: true }).count()) {
      await page.getByRole('button', { name: 'Reveal answer', exact: true }).click();
      await page.getByRole('button', { name: /3 · Got it/ }).click();
    } else {
      const answer = page.getByRole('textbox');
      await answer.fill('een antwoord');
      await expect(answer).toHaveValue('een antwoord');
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    }
    await expect(page.locator('.answer-feedback')).toBeVisible();
    await page.getByRole('button', { name: /Next challenge|See your results/ }).click();
  }
  await expect(page.locator('.session-complete')).toBeVisible();
  await page.reload();
  await expect(page.locator('.session-complete')).toBeVisible();
});
