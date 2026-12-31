// Stops a deploy while placeholder details are still in place.
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8').then(JSON.parse);
const [site, photos, wrangler] = await Promise.all([read('src/content/site.json'), read('src/content/photos.json'), read('wrangler.json')]);
const { vars, routes, ratelimits } = wrangler.env.production;
const issues = [];
const need = (condition, message) => { if (!condition) issues.push(message); };
const url = URL.canParse(site.url) ? new URL(site.url) : undefined;
const placeholders = Object.keys(photos).filter(id => photos[id].placeholder);

need(!site.logoPlaceholder, 'Add the final logo, or keep the current one, then set logoPlaceholder to false in site.json.');
need(url?.protocol === 'https:' && vars.SITE_URL === url.origin, 'Set the same https:// address as url in site.json and SITE_URL in wrangler.json.');
need(routes.some(route => route.custom_domain && route.pattern === url?.hostname), 'Add the domain to env.production.routes in wrangler.json.');
need(site.email && !site.emailPlaceholder, 'Set an email address you check, then set emailPlaceholder to false in site.json.');
need(!site.phonePlaceholder, 'Set the real phone number (or clear it), then set phonePlaceholder to false in site.json.');
need(site.pricesConfirmed, 'Confirm every "from" price, then set pricesConfirmed to true in site.json.');
need(site.policiesConfirmed, 'Confirm the FAQ answers, reply time and what is included, then set policiesConfirmed to true in site.json.');
need(site.designerConfirmed, 'Check that you can make everything on the /design menu (src/shared/design.ts), then set designerConfirmed to true in site.json.');
need(!placeholders.length, `Replace or approve ${placeholders.length} placeholder photos: set placeholder to false in photos.json.`);
need(site.turnstileSiteKey, 'Add the public Turnstile key to site.json. The form stays off without it.');
need(vars.EMAIL_FROM && vars.LEAD_EMAIL, 'Set EMAIL_FROM (a sender verified in Resend) and LEAD_EMAIL in wrangler.json.');
need(ratelimits?.some(binding => binding.name === 'RATE_LIMITER'), 'Keep the RATE_LIMITER binding in wrangler.json.');

if (issues.length) {
  console.error(['Not ready to publish:', ...issues.map(issue => `- ${issue}`)].join('\n'));
  process.exit(1);
}
const homepage = await readFile(new URL('../dist/client/index.html', import.meta.url), 'utf8');
if (homepage.includes('noindex') || !homepage.includes(`rel="canonical" href="${url.origin}/"`)) {
  console.error('The build is out of date. Run npm run build, then try again.');
  process.exit(1);
}
console.log('Ready to publish. Also confirm RESEND_API_KEY and TURNSTILE_SECRET_KEY are set: wrangler secret list --env production');
