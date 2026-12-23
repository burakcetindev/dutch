import { NextRequest } from 'next/server';
import { checkAccess, checkWrite } from '@/lib/api';

const request = (host: string, origin?: string) =>
  new NextRequest(`http://${host}/api/vocabulary-db`, {
    headers: { host, ...(origin ? { origin } : {}), 'content-type': 'application/json' },
  });

afterEach(() => {
  delete process.env.APP_ORIGIN;
});
test('accepts local tools and same-origin local browsers', () => {
  expect(() => checkAccess(request('localhost:3000'))).not.toThrow();
  expect(() => checkWrite(request('127.0.0.1:3000', 'http://127.0.0.1:3000'))).not.toThrow();
  expect(() => checkAccess(request('[::1]:3000'))).not.toThrow();
});
test('rejects hostile Host headers even when Origin matches', () => {
  expect(() => checkAccess(request('rebound.example:3000', 'http://rebound.example:3000'))).toThrow(
    'local hostname',
  );
  expect(() => checkAccess(request('localhost.evil.example:3000'))).toThrow();
});
test('rejects cross-origin reads and non-JSON writes', () => {
  expect(() => checkAccess(request('localhost:3000', 'https://other.example'))).toThrow();
  expect(() =>
    checkWrite(new NextRequest('http://localhost:3000', { headers: { host: 'localhost:3000' } })),
  ).toThrow('application/json');
});
test('allows only an explicitly configured proxy origin', () => {
  process.env.APP_ORIGIN = 'https://dutch.example';
  const proxied = new NextRequest('http://localhost/api/vocabulary-db', {
    headers: { host: 'dutch.example', origin: 'https://dutch.example' },
  });
  expect(() => checkAccess(proxied)).not.toThrow();
  expect(() => checkAccess(request('other.example'))).toThrow();
});
