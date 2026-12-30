/** @jest-environment node */

import { NextRequest } from 'next/server';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';
import { POST } from './route';

jest.mock('@/lib/supabase/admin', () => ({
  requireSupabaseAdminClient: jest.fn(),
}));

const insert = jest.fn();
const valid = {
  topic: 'chapter',
  name: ' Ada ',
  email: 'ada@example.com',
  school: 'NYU',
  message: 'Hello',
};
const fetchMock = jest.fn();
const verdict = (result: object) =>
  fetchMock.mockResolvedValue({ json: async () => result });

let nextIp = 0;
function post(body: string | object | null, ip = `ip-${nextIp++}`) {
  return POST(
    new NextRequest('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'cf-connecting-ip': ip },
      body:
        typeof body === 'string'
          ? body
          : JSON.stringify(body && { turnstileToken: 'token', ...body }),
    })
  );
}

beforeEach(() => {
  global.fetch = fetchMock;
  fetchMock.mockReset();
  verdict({ success: true });
  insert.mockReset().mockResolvedValue({ error: null });
  jest
    .mocked(requireSupabaseAdminClient)
    .mockReturnValue({ from: () => ({ insert }) } as never);
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

it('saves only the known, trimmed fields', async () => {
  const res = await post({ ...valid, handled_at: 'now', id: 'x' });
  expect(res.status).toBe(200);
  expect(insert).toHaveBeenCalledWith({ ...valid, name: 'Ada' });
});

it('allows a sponsor without a school', async () => {
  await post({ ...valid, topic: 'sponsorship', school: '' });
  expect(insert).toHaveBeenCalledWith(
    expect.objectContaining({ topic: 'sponsorship', school: null })
  );
});

it.each([
  ['bad JSON', '{'],
  ['null', null],
  ['unknown topic', { ...valid, topic: 'other' }],
  ['bad email', { ...valid, email: 'nope' }],
  ['missing school', { ...valid, school: ' ' }],
  ['long message', { ...valid, message: 'a'.repeat(5001) }],
  ['filled honeypot', { ...valid, extra: 'spam' }],
])('rejects %s', async (_name, body) => {
  expect((await post(body)).status).toBe(400);
  expect(insert).not.toHaveBeenCalled();
});

it('reports a failed save instead of a false success', async () => {
  insert.mockResolvedValue({ error: { message: 'no table' } });
  const res = await post(valid);
  expect(res.status).toBe(500);
  expect((await res.json()).success).toBe(false);
});

it('rate limits repeated submissions from one IP', async () => {
  for (let i = 0; i < 5; i++) {
    expect((await post(valid, 'same')).status).toBe(200);
  }
  expect((await post(valid, 'same')).status).toBe(429);
});

it.each([
  ['a missing token', { turnstileToken: undefined }, { success: true }],
  [
    'a rejected token',
    {},
    { success: false, 'error-codes': ['invalid-input-response'] },
  ],
])('blocks %s', async (_name, extra, result) => {
  verdict(result);
  expect((await post({ ...valid, ...extra })).status).toBe(403);
  expect(insert).not.toHaveBeenCalled();
});

it('fails closed when the bot check itself is broken', async () => {
  verdict({ success: false, 'error-codes': ['invalid-input-secret'] });
  expect((await post(valid)).status).toBe(500);
  fetchMock.mockRejectedValue(new Error('offline'));
  expect((await post(valid)).status).toBe(500);
  expect(insert).not.toHaveBeenCalled();
});
