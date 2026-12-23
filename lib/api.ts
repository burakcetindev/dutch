import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from './validation';
import { ConflictError } from './repository';

/** Block cross-site writes to the personal, local-only database. */
export function checkWrite(request: NextRequest) {
  const origin = request.headers.get('origin');
  // Next can normalize its internal URL to localhost; Host retains the browser-facing address.
  const expected = process.env.APP_ORIGIN || `${request.nextUrl.protocol}//${request.headers.get('host') || request.nextUrl.host}`;
  if ((origin && origin !== expected) || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new ForbiddenError('Cross-site writes are not allowed.');
  }
  if (!request.headers.get('content-type')?.includes('application/json'))
    throw new ValidationError('Use application/json.');
}

/** Bound JSON requests before parsing, including requests without Content-Length. */
export async function readJson(request: NextRequest) {
  checkWrite(request);
  const limit = 10 * 1024 * 1024;
  if (Number(request.headers.get('content-length')) > limit)
    throw new ValidationError('Import must be under 10 MB.');
  const reader = request.body?.getReader();
  if (!reader) throw new ValidationError('A JSON body is required.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new ValidationError('Import must be under 10 MB.');
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ValidationError('Invalid JSON.');
  }
}

/** Map expected errors to useful responses without leaking database internals. */
export function apiError(error: unknown) {
  if (error instanceof ValidationError)
    return NextResponse.json({ error: error.message }, { status: 400 });
  if (error instanceof ForbiddenError)
    return NextResponse.json({ error: error.message }, { status: 403 });
  if (error instanceof ConflictError || (error as { code?: string })?.code === '23505') {
    return NextResponse.json(
      { error: error instanceof ConflictError ? error.message : 'That word or ID already exists.' },
      { status: 409 },
    );
  }
  console.error('Vocabulary request failed:', error);
  return NextResponse.json(
    { error: 'Could not complete the request. Check the database connection and try again.' },
    { status: 500 },
  );
}
class ForbiddenError extends Error {}
