import { NextRequest, NextResponse } from 'next/server';
import { ValidationError, ConflictError, ForbiddenError } from './errors';

/** Restrict this personal API to loopback hosts, or one explicitly configured proxy origin. */
export function checkAccess(request: NextRequest) {
  const host = request.headers.get('host');
  if (!host) throw new ForbiddenError('A valid local hostname is required.');
  let address: URL;
  try {
    address = new URL(`${request.nextUrl.protocol}//${host}`);
  } catch {
    throw new ForbiddenError('Invalid hostname.');
  }
  const configured = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN) : undefined;
  const allowed = configured
    ? address.host === configured.host
    : ['localhost', '127.0.0.1', '[::1]'].includes(address.hostname);
  if (!allowed)
    throw new ForbiddenError('This personal app only accepts its configured local hostname.');
  const origin = request.headers.get('origin');
  const expected = configured?.origin || address.origin;
  if ((origin && origin !== expected) || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new ForbiddenError('Cross-site access is not allowed.');
  }
}

/** Require same-origin JSON writes as well as a trusted host. */
export function checkWrite(request: NextRequest) {
  checkAccess(request);
  if (!request.headers.get('content-type')?.includes('application/json'))
    throw new ValidationError('Use application/json.');
}

/** Bound JSON requests before parsing, including requests without Content-Length. */
export async function readJson(request: NextRequest, limit = 10 * 1024 * 1024) {
  checkWrite(request);
  if (Number(request.headers.get('content-length')) > limit)
    throw new ValidationError(`The file must be under ${Math.floor(limit / 1024 / 1024)} MB.`);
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
      throw new ValidationError(`The file must be under ${Math.floor(limit / 1024 / 1024)} MB.`);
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
  console.error('Vocabulary request failed:', {
    name: error instanceof Error ? error.name : 'UnknownError',
    code: (error as { code?: string })?.code,
  });
  return NextResponse.json(
    { error: 'Could not complete the request. Check the database connection and try again.' },
    { status: 500 },
  );
}
