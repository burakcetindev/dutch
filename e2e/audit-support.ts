import { APIRequestContext, expect } from '@playwright/test';
export async function api(
  request: APIRequestContext,
  path: string,
  data?: unknown,
  method = data ? 'POST' : 'GET',
) {
  const response = await request.fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(data !== undefined ? { data } : {}),
  });
  expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBe(true);
  return response.json();
}
export async function installPacks(request: APIRequestContext) {
  for (const id of ['starter', 'lexicon', 'situations']) await api(request, '/api/packs', { id });
}
export async function endActive(request: APIRequestContext) {
  const overview = await api(request, '/api/learning');
  if (overview.game.activeSession)
    await api(request, '/api/study', { action: 'abandon', id: overview.game.activeSession.id });
}
