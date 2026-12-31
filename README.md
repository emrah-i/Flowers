# SE Floral

A flower shop site: bouquets with starting prices, wedding and engagement flowers, and a request form. One page, built with SolidJS, Vite and Tailwind CSS 4, and prerendered to HTML. A Hono Worker on Cloudflare serves it and sends each request by email through Resend.

Live address: https://sefloral.com (not published yet). The phone, prices and photos are still placeholders.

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
| The bouquet designer’s flowers, colors, sizes, papers, ribbons and looks | `src/shared/design.ts` |
| The bouquets at the top of the home page | `heroes` in `scripts/designer/thumbnails.ts`, then `node scripts/designer/thumbnails.mjs hero` |
| Colors and fonts | `@theme` at the top of `src/styles.css` |

Reviews stay hidden until you add real ones: `{ "name": "…", "occasion": "…", "text": "…" }`.

### Pictures

Every flower picture on the home page is made by the bouquet designer, so it shows something on the menu. The page says they are computer pictures. To change one, edit `scenes` in `scripts/designer/thumbnails.ts`, then run `node scripts/designer/thumbnails.mjs scene:rose-box` (or `scene` for all of them), and update its `alt` in `src/content/photos.json`. `share` is the picture people see when someone sends a link to the site.

To use your own photos instead, name each file after an id in `photos.json` (for example `rose-box.jpg`), then:

```sh
npm run photos:prepare -- /folder/with/your/photos
```

This writes the web sizes (it needs `ffmpeg`). Update `alt`, remove `render`, and once most are real photos, change the note under the bouquets in `src/App.tsx`.

## The bouquet designer

`/design` lets a customer build a bouquet and see it as they go, from the side, from above, or freely turned and zoomed: ten types from a wrapped bouquet to a wrist corsage, up to four flowers or colors, greenery, filler, paper or a box, four ribbon sizes, letters, a printed ribbon and extras. The home page links to it from the menu, the top, the bouquets, the celebrations and the form. Search engines may list it once the site is live. The address holds the whole design, so a copied link opens the same bouquet. Its request form sends you the recipe, that link, and an example photo if they add one.

The picture is a 3D render made in the browser. The page says so beside it. The live picture and saved pictures are signed with the SE monogram and sefloral.com. The flowers and paper are in `public/designer`, and a page loads only the flowers its design uses.

- **Menu.** `src/shared/design.ts` lists every choice. Remove what you can’t source, but never rename an `id`: saved links use them. Gifts such as a teddy bear are written into the request, not drawn.
- **Small pictures.** The designer photographs its own menu. After changing a look, color, paper or ribbon, run `node scripts/designer/thumbnails.mjs`.
- **Flowers.** Ten come from free 3D scans, shared under CC BY 4.0 and credited at the bottom of the page. Keep those credits. They are listed in `src/designer/scene/scans.json`. The rest are built petal by petal in `scripts/designer/flowers/grown.mjs`. To make them again, download each scan as a `.glb` file named after its `id`, then run `FLOWER_FILES=/folder/with/scans node scripts/designer/flowers/build.mjs` and the small pictures command above.
- **Everything else.** `src/designer/arrange.ts` places the flowers. In `src/designer/scene`, `bouquet.ts` puts the bouquet together, `wrap.ts` shapes the paper, ribbon and extras, and `engine.ts` lights it.

## Launch checklist

`npm run deploy` refuses to publish until every item below is done, and prints what is missing.

1. **Logo.** Done. The originals are in `../Logos`. The site uses `public/images/logo.webp`, trimmed from `Logo Trans.png`, and the icons in `public`.
2. **Contact details.** `hello@sefloral.com` is confirmed. Set `phone` in `site.json`, then `phonePlaceholder` to `false`. Leave `phone` empty to hide every call link.
3. **Prices.** Check every "from" price in `src/content/bouquets.json`, then set `pricesConfirmed` to `true`.
4. **Promises.** Read the FAQ, steps and included services in `src/shared/content.ts`, the reply time in `site.json`, and the privacy note in `src/App.tsx`. Then set `policiesConfirmed` to `true`.
5. **Designer menu.** Check that you can make everything on the `/design` menu, then set `designerConfirmed` to `true` in `site.json`.
6. **Pictures.** Check that you can make what each one shows. They can go live as they are.
7. **Domain.** `sefloral.com` and `www.sefloral.com` are set in `site.json` and `wrangler.json`. If the address changes, update both files. Add the domain to the same Cloudflare account before the first deploy.
8. **Spam check.** Create a Cloudflare Turnstile widget. Put its public key in `turnstileSiteKey` and its secret in `.env.secrets`.
9. **Email.** Verify your sending domain in Resend. `EMAIL_FROM` and `LEAD_EMAIL` are set to `hello@sefloral.com` in `wrangler.json`. Put a Resend API key in `.env.secrets` (`RESEND_API_KEY=` and `TURNSTILE_SECRET_KEY=`, one per line; Git ignores it). With both filled in, run `npx wrangler secret bulk .env.secrets --env production`. Never put either key in `wrangler.json`.
10. **Publish.** `npm run deploy`, then send yourself one real request with each reply method.

The production rate limit uses `namespace_id` 1005. It must be unique among the Workers in your Cloudflare account.

For cookie-free visitor counts, set `FLOWERS_ANALYTICS_TOKEN` to your Cloudflare Web Analytics token when you build.
