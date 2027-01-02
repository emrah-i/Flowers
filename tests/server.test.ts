import { afterEach, expect, it, vi } from 'vitest';
import { leadEmail } from '../src/server/email';
import type { Env } from '../src/server/env';
import heroes from '../src/content/heroes.json';
import { requestItems } from '../src/shared/content';
import { favorites, pickFor, shopDay, startPath, turnsFrom } from '../src/shared/daily';
import { inquiry } from './fixtures';

vi.mock('../src/content/site.json', async original => ({
  default: { ...(await original<{ default: object }>()).default, url: 'https://flowers.example', turnstileSiteKey: 'site-key' },
}));
const { app } = await import('../src/server/index');

const production = {
  RESEND_API_KEY: 'resend-key', TURNSTILE_SECRET_KEY: 'turnstile-key', RATE_LIMITER: { limit: async () => ({ success: true }) },
  ASSETS: { fetch: async () => new Response('page') },
} as unknown as Env;
const staging = { ENVIRONMENT: 'staging', ASSETS: production.ASSETS } as Env;

const post = (env: Env, body: unknown, { host = 'https://flowers.example', headers = {} } = {}) => app.request(`${host}/api/inquiries`, {
  method: 'POST',
  headers: { Origin: host, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.5', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
}, env);

/** Stands in for Turnstile and Resend. */
function services({ human = true, resend = () => Response.json({ data: [{ id: 'a' }, { id: 'b' }] }) } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return url.includes('turnstile') ? Response.json({ success: human, action: 'inquiry', hostname: 'flowers.example' }) : resend();
  });
  return { calls, emails: () => calls.filter(call => call.url.includes('resend')) };
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('verifies the visitor, then emails the owner and the customer once', async () => {
  const { calls, emails } = services();
  const response = await post(production, inquiry());
  expect(response.status).toBe(202);
  expect(await response.json()).toEqual({ accepted: true, preview: false });
  expect(calls[0].url).toContain('turnstile');
  expect(emails()).toHaveLength(1);
  expect(emails()[0].init.headers).toMatchObject({ Authorization: 'Bearer resend-key', 'Idempotency-Key': `flowers/inquiry/${inquiry().key}` });
  expect(JSON.parse(String(emails()[0].init.body)).map((email: { to: string[] }) => email.to[0])).toEqual([leadEmail, 'ayse@example.com']);
});

it('attaches an example photo to the owner’s email only', async () => {
  const photo = `/9j/${'A'.repeat(400)}`;
  const { emails } = services({ resend: () => Response.json({ id: 'a' }) });
  expect((await post(production, inquiry({ photo }))).status).toBe(202);
  // Resend can’t attach files to a batch, so each email goes by itself.
  expect(emails().map(call => call.url)).toEqual(['https://api.resend.com/emails', 'https://api.resend.com/emails']);
  const [lead, confirmation] = emails().map(call => JSON.parse(String(call.init.body)));
  expect(lead).toMatchObject({ to: [leadEmail], attachments: [{ filename: 'example.jpg', content: photo, content_type: 'image/jpeg' }] });
  expect(confirmation.to).toEqual(['ayse@example.com']);
  expect(JSON.stringify(confirmation)).not.toContain(photo);
  expect(new Set(emails().map(call => (call.init.headers as Record<string, string>)['Idempotency-Key'])).size).toBe(2);
});

it('counts a request with a photo as sent once the owner has it', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let count = 0;
  services({ resend: () => count++ ? Response.json({ name: 'error' }, { status: 500 }) : Response.json({ id: 'a' }) });
  expect((await post(production, inquiry({ photo: '/9j/AAAA' }))).status).toBe(202);
  services({ resend: () => Response.json({ name: 'error' }, { status: 500 }) });
  expect((await post(production, inquiry({ photo: '/9j/AAAA' }))).status).toBe(503);
});

it('accepts only a JPEG of a sensible size as a photo', async () => {
  const { emails } = services();
  for (const photo of ['iVBORw0KGgo=', '/9j/AAA', '/9j/<svg>', 'data:image/jpeg;base64,/9j/AAAA', `/9j/${'A'.repeat(900_000)}`]) {
    const response = await post(production, inquiry({ photo }));
    expect(response.status).toBe(400);
    expect((await response.json<{ message: string }>()).message).toContain('photo');
  }
  expect(emails()).toEqual([]);
});

it('says so when email could not be sent', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  services({ resend: () => Response.json({ name: 'error' }, { status: 500 }) });
  expect((await post(production, inquiry())).status).toBe(503);
  services({ resend: () => Response.json({ name: 'invalid_idempotent_request' }, { status: 409 }) });
  const changed = await post(production, inquiry());
  expect(changed.status).toBe(409);
  expect(await changed.json()).toMatchObject({ newKey: true });
});

it('stops bots, floods and other websites before any email', async () => {
  const { emails } = services({ human: false });
  expect((await post(production, inquiry())).status).toBe(403);
  expect((await post(production, inquiry({ website: 'http://spam.example' }))).status).toBe(202);
  expect((await post(production, inquiry(), { headers: { Origin: 'https://other.example' } })).status).toBe(403);
  const limited = { ...production, RATE_LIMITER: { limit: async () => ({ success: false }) } } as unknown as Env;
  expect((await post(limited, inquiry())).status).toBe(429);
  expect(emails()).toEqual([]);
});

it('rejects malformed requests', async () => {
  expect((await post(production, 'not json')).status).toBe(400);
  expect((await post(production, inquiry(), { headers: { 'Content-Type': 'text/plain' } })).status).toBe(415);
  expect((await post(production, inquiry({ note: 'x'.repeat(1_000_000) }))).status).toBe(413);
  expect(await (await post(production, inquiry({ name: '' }))).json()).toMatchObject({ fields: { name: expect.any(String) } });
});

it('refuses requests while production is not fully set up', async () => {
  const { calls } = services();
  for (const name of ['RESEND_API_KEY', 'TURNSTILE_SECRET_KEY', 'RATE_LIMITER'] as const) {
    expect((await post({ ...production, [name]: undefined }, inquiry())).status).toBe(503);
  }
  expect(calls).toEqual([]);
});

it('accepts preview requests on this computer without sending anything', async () => {
  const { calls } = services();
  const response = await post(staging, inquiry(), { host: 'http://localhost:8801' });
  expect(await response.json()).toEqual({ accepted: true, preview: true });
  expect(calls).toEqual([]);
  expect((await post(staging, inquiry(), { host: 'https://staging.example' })).status).toBe(503);
});

it('opens the home page with the bouquet of the day', async () => {
  const asked: string[] = [];
  let status = 200;
  const env = { ...production, ASSETS: { fetch: async (request: Request) => {
    const { pathname } = new URL(request.url);
    asked.push(pathname);
    return new Response('page', { status: pathname === '/' ? 200 : status });
  } } } as unknown as Env;
  await app.request('https://flowers.example/', {}, env);
  expect(asked).toEqual([startPath(pickFor(shopDay()))]);
  status = 404;
  expect((await app.request('https://flowers.example/', {}, env)).status).toBe(200);
  expect(asked.at(-1)).toBe('/');
  expect((await app.request('https://flowers.example/start/basket', {}, env)).headers.get('Location')).toBe('/');
});

it('opens with roses, tulips or lilies, then shows the other two before anything else', () => {
  expect(heroes.slice(0, favorites).map(item => item.id)).toEqual(['long-stem-roses', 'tulips', 'lilies']);
  for (const { item } of heroes) expect(requestItems.map(({ id }) => id)).toContain(item);
  for (let day = 20_000; day < 20_100; day++) {
    const first = pickFor(day);
    expect(first).toBeLessThan(favorites);
    expect(pickFor(day + 1)).not.toBe(first);
    const turns = turnsFrom(first);
    expect(turns[0]).toBe(first);
    expect(turns.slice(0, favorites).sort()).toEqual([0, 1, 2]);
    expect(new Set(turns).size).toBe(heroes.length);
  }
});

it('shows every opening bouquet in turn, never the same one two days running', () => {
  for (let day = 20_000; day < 21_000; day++) expect(pickFor(day, 10)).not.toBe(pickFor(day + 1, 10));
  expect(new Set(Array.from({ length: 10 }, (_, day) => pickFor(20_000 + day, 10))).size).toBe(10);
  // Midnight in Maryland, in winter and in summer.
  expect(shopDay(new Date('2027-01-02T04:59:00Z'))).toBe(shopDay(new Date('2027-01-01T12:00:00Z')));
  expect(shopDay(new Date('2027-07-02T04:01:00Z'))).toBe(shopDay(new Date('2027-07-01T12:00:00Z')) + 1);
});

it('sends designer links to the home page while the designer is off', async () => {
  for (const path of ['/design', '/design/', '/design.html', '/design?d=1.box.1.rose_blush_20']) {
    const response = await app.request(`https://flowers.example${path}`, {}, production);
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/');
  }
});

it('redirects www to the main address and serves the site', async () => {
  const redirect = await app.request('https://www.flowers.example/?a=1', {}, production);
  expect(redirect.status).toBe(308);
  expect(redirect.headers.get('Location')).toBe('https://flowers.example/?a=1');
  expect(await (await app.request('https://flowers.example/', {}, production)).text()).toBe('page');
  expect((await app.request('https://flowers.example/api/other', {}, production)).status).toBe(404);
});
