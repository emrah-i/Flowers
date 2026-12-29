# Flowers by Salvi

A flower shop site: bouquets with starting prices, wedding and engagement flowers, and a request form. One page, built with SolidJS, Vite and Tailwind CSS 4, and prerendered to HTML. A Hono Worker on Cloudflare serves it and sends each request by email through Resend.

Live address: https://flowersbysalvi.com (not published yet). The logo, phone, email, prices and photos are still placeholders.

## Preview it

Needs Node.js 22.13 or newer.

```sh
npm ci
npm run build:preview
npm run dev:worker
```

Open http://localhost:8801. The preview form checks requests but never emails them. After another build, restart `dev:worker`.

For live editing, run `npm run dev` in a second terminal and open http://localhost:5181.

## Test it

```sh
npx playwright install chromium webkit   # once
npm run test:all
```

This runs the type check, the unit and server tests, and browser tests on desktop, Android and iPhone sizes.

## Change the content

| To change | Edit |
| --- | --- |
| Name, phone, email, area, reply time, reviews | `src/content/site.json` |
| Bouquets and prices | `src/content/bouquets.json` |
| Wedding and engagement flowers | `celebration` in `src/shared/content.ts` |
| Questions, steps and other page text | `src/shared/content.ts`, `src/App.tsx` |
| Colors and fonts | `@theme` at the top of `src/styles.css` |

Reviews stay hidden until you add real ones: `{ "name": "…", "occasion": "…", "text": "…" }`.

### Photos

Every photo is a free-license Unsplash placeholder. Its source is in `src/content/photos.json`. To replace some, name your files after their ids there (for example `ribbon-bouquet.jpg`), then:

```sh
npm run photos:prepare -- /folder/with/your/photos
```

This writes the web sizes (it needs `ffmpeg`). Update `alt` to describe the new photo and set `placeholder` to `false`.

The tag in the main photo had another shop’s name on it, so it was blanked out.

## Launch checklist

`npm run deploy` refuses to publish until every item below is done, and prints what is missing.

1. **Logo.** Replace `src/components/Logo.tsx` and `public/favicon.svg`, or keep the current mark, then set `logoPlaceholder` to `false` in `src/content/site.json`.
2. **Contact details.** `hello@flowersbysalvi.com` is a guess. Set `email` and `phone` in `site.json`, then `emailPlaceholder` and `phonePlaceholder` to `false`. Leave `phone` empty to hide every call link.
3. **Prices.** Check every "from" price in `src/content/bouquets.json`, then set `pricesConfirmed` to `true`.
4. **Promises.** Read the FAQ, steps and included services in `src/shared/content.ts`, the reply time in `site.json`, and the privacy note in `src/App.tsx`. Then set `policiesConfirmed` to `true`.
5. **Photos.** Swap in your own (below), or set `placeholder` to `false` for any stock photo you decide to keep.
6. **Domain.** `flowersbysalvi.com` and `www.flowersbysalvi.com` are already set in `site.json` and `wrangler.json`. Add the domain to the same Cloudflare account before the first deploy.
7. **Spam check.** Create a Cloudflare Turnstile widget. Put its public key in `turnstileSiteKey` and its secret in the Worker: `npx wrangler secret put TURNSTILE_SECRET_KEY --env production`.
8. **Email.** Verify your sending domain in Resend. Set `EMAIL_FROM` and `LEAD_EMAIL` in `wrangler.json`, then `npx wrangler secret put RESEND_API_KEY --env production`.
9. **Publish.** `npm run deploy`, then send yourself one real request with each reply method.

The production rate limit uses `namespace_id` 1005. It must be unique among the Workers in your Cloudflare account.

For cookie-free visitor counts, set `FLOWERS_ANALYTICS_TOKEN` to your Cloudflare Web Analytics token when you build.
