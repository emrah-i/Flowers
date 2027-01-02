import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { site } from '../shared/content';
import { pickFor, shopDay, startPath } from '../shared/daily';
import { photoLimit } from '../shared/photo';
import { validateInquiry } from './inquiry';
import type { Env } from './env';
import { sendInquiryEmails } from './notifications';

export const app = new Hono<{ Bindings: Env }>();
const unavailable = { message: `The form isn’t available right now. Please email us at ${site.email}.` };
const isLocalHost = (host: string) => ['localhost', '127.0.0.1', '[::1]'].includes(host);
const isLocalOrigin = (origin: string) => {
  try { return isLocalHost(new URL(origin).hostname); } catch { return false; }
};

app.use('*', async (context, next) => {
  const url = new URL(context.req.url);
  if (context.env.ENVIRONMENT !== 'staging' && site.url) {
    const canonical = new URL(site.url);
    if (url.origin !== canonical.origin && (url.hostname === canonical.hostname || url.hostname === `www.${canonical.hostname}`)) {
      canonical.pathname = url.pathname;
      canonical.search = url.search;
      return context.redirect(canonical.href, 308);
    }
  }
  await next();
  if (context.env.ENVIRONMENT === 'staging') context.header('X-Robots-Tag', 'noindex, nofollow');
  if (url.pathname.startsWith('/api/')) {
    context.header('Cache-Control', 'no-store');
    context.header('X-Content-Type-Options', 'nosniff');
  }
});

app.get('/api/health', context => context.json({ ok: true }));

app.post('/api/inquiries', bodyLimit({
  maxSize: photoLimit + 16_384,
  onError: context => context.json({ message: 'Your request is too large.' }, 413),
}), async context => {
  const env = context.env;
  const url = new URL(context.req.url);
  // Only a staging Worker on this computer may accept requests without sending email.
  const local = env.ENVIRONMENT === 'staging' && isLocalHost(url.hostname);
  const origin = context.req.header('Origin') ?? '';
  if (local ? !isLocalOrigin(origin) : origin !== url.origin) {
    return context.json({ message: 'Send the form from our website.' }, 403);
  }
  if (context.req.header('Content-Type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    return context.json({ message: 'Send a JSON request.' }, 415);
  }
  if (!local && (env.ENVIRONMENT === 'staging' || !env.RATE_LIMITER || !env.TURNSTILE_SECRET_KEY
    || !site.turnstileSiteKey || !env.RESEND_API_KEY)) {
    return context.json(unavailable, 503);
  }

  const ip = context.req.header('CF-Connecting-IP');
  if (env.RATE_LIMITER && ip && !(await env.RATE_LIMITER.limit({ key: `inquiry:${ip}` })).success) {
    context.header('Retry-After', '60');
    return context.json({ message: 'Please wait a minute, then try again.' }, 429);
  }

  let input: unknown;
  try { input = await context.req.json(); } catch { return context.json({ message: 'Send a valid request.' }, 400); }
  // Bots fill the hidden field. Accept quietly so they learn nothing.
  if (input && typeof input === 'object' && 'website' in input && typeof input.website === 'string' && input.website.trim()) {
    return context.json({ accepted: true, preview: local }, 202);
  }

  const result = validateInquiry(input);
  if (!result.ok) return context.json(result, 400);
  if ((!local || env.TURNSTILE_SECRET_KEY) && !(await verifyTurnstile(result.data.token, env.TURNSTILE_SECRET_KEY || '', url.hostname))) {
    return context.json({ message: 'Please complete the verification again.', refreshToken: true }, 403);
  }

  if (!local) {
    const sent = await sendInquiryEmails(env, result.data);
    if (sent === 'changed') return context.json({ message: 'Your request changed while sending. Please send it again.', newKey: true }, 409);
    if (sent !== 'accepted') {
      return context.json({ message: `We couldn’t confirm your request went through. Please try again, or email ${site.email}.` }, 503);
    }
  }
  return context.json({ accepted: true, preview: local }, 202);
});

async function verifyTurnstile(token: string, secret: string, hostname: string) {
  if (!token || !secret) return false;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, idempotency_key: crypto.randomUUID() }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    const result = await response.json<{ success?: boolean; action?: string; hostname?: string }>();
    return result.success === true && result.action === 'inquiry' && result.hostname === hostname;
  } catch { return false; }
}

app.all('/api/*', context => context.json({ message: 'Endpoint not found.' }, 404));
// The home page opens with a different bouquet each day. If that page is missing, the usual one still loads.
app.get('/', async context => {
  const page = await context.env.ASSETS.fetch(new Request(new URL(startPath(pickFor(shopDay())), context.req.url), context.req.raw));
  return page.ok || page.status === 304 ? page : context.env.ASSETS.fetch(context.req.raw);
});
app.get('/start/*', context => context.redirect('/', 302));
// DESIGNER OFF: saved links and search results lead to the home page. Temporary (302), so browsers don’t remember it. Take these two lines out when the designer comes back.
for (const path of ['/design/*', '/design.html']) app.get(path, context => context.redirect('/', 302));
app.all('*', context => context.env.ASSETS.fetch(context.req.raw));
app.onError((error, context) => {
  console.error(JSON.stringify({ event: 'request_failed', name: error.name }));
  context.header('Cache-Control', 'no-store');
  return context.json(unavailable, 503);
});

export default { fetch: app.fetch } satisfies ExportedHandler<Env>;
