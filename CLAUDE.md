# Flowers by Salvi website

Single-page SolidJS site on a Hono Cloudflare Worker. Setup, content and launch steps are in `README.md`. Its sibling, `../../Events By Mira/Website`, shares the same structure, so carry a fix in shared code over to it: `src/server/index.ts`, `src/lib/submission.ts`, `src/lib/turnstile.ts`, `src/shared/validate.ts`, `src/components/fields.tsx`, `scripts/`.

## Rules

- Everything stated must be true. No invented reviews, counts, awards or "our past work" captions on stock photos. Reviews appear only once they are real.
- The audience is broad, and the site quietly welcomes Turkish families. Keep Turkish to short labels marked `lang="tr"`. Never announce the audience in the copy.
- One main action: "Request Flowers". Don't add a second competing button.
- Keep the form short. One contact field follows the chosen reply method.
- `src/shared` runs in the browser, the prerender and the Worker, so nothing there may use `import.meta.env` or `window`.
- The security policy blocks inline styles. Use classes, not `style` attributes.
- Import Font Awesome icons by name in `Icon.tsx`. Load anything heavy or rarely used on demand.
- Confirmation emails go to an address a stranger typed. Never put free text from the form in them.
- Elsie, the heading font, has no ş, ğ or İ. Set Turkish words in the body font. If the final name uses one of those letters, choose another heading font.
- The ribbon is the signature: under headings, joining the rings, and tied around the form.

## Before you finish

Run `npm run test:all`, then look at the page at 390, 820 and 1440 px.
