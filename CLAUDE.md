# SE Floral website

Single-page SolidJS site on a Hono Cloudflare Worker. Setup, content and launch steps are in `README.md`. Its sibling, `../../Events By Mira/Website`, shares the same structure, so carry a fix in shared code over to it: `src/server/index.ts`, `src/lib/submission.ts`, `src/lib/turnstile.ts`, `src/shared/validate.ts`, `src/components/fields.tsx`, `scripts/`.

## Rules

- Everything stated must be true. No invented reviews, counts, awards or "our past work" captions on stock photos. Reviews appear only once they are real.
- The audience is broad, and the site quietly welcomes Turkish families. Keep Turkish to short labels marked `lang="tr"`. Never announce the audience in the copy.
- One main action: "Request Flowers", always the only filled button beside it. The owner wants the bouquet designer easy to find too, so quiet links and outlined buttons to it are welcome.
- Keep the form short. One contact field follows the chosen reply method.
- `src/shared` runs in the browser, the prerender and the Worker, so nothing there may use `import.meta.env` or `window`.
- The security policy blocks inline styles. Use classes, not `style` attributes.
- Import Font Awesome icons by name in `Icon.tsx`. Load anything heavy or rarely used on demand.
- Confirmation emails go to an address a stranger typed. Never put free text from the form in them.
- Headings use PT Serif Bold Italic, chosen to go with the logo’s lettering. Elsie stays only for capitals printed on ribbon in the designer, so saved designs keep their look.
- `/design`, the bouquet designer, is linked across the home page at the owner’s request. Search engines may list it.
- The designer’s live picture and saved pictures always carry the SE monogram and sefloral.com.
- Every flower picture on the home page is a render of something on the designer’s menu, and the page says so. Match each one to the words beside it.
- Links within the home page scroll there with `src/lib/motion.ts` and leave the address alone.
- `Fold.tsx` opens and closes smoothly. Use it instead of a bare `details`.
- Saved links hold `src/shared/design.ts` ids. Never rename one. If the code’s format has to change, start it with a new number and keep reading the old one.
- The home page must not import `design.ts` or `src/designer/`, which would make every visitor download them.
- The designer’s picture must look like a photo, not a drawing. The same design and `seed` must always paint the same bouquet. The free view shows every side, so check changes up close from the front, back, sides and above: petals must not cut through each other, and nothing may float.
- The ribbon is the signature: under headings, joining the rings, and tied around the form.

## Before you finish

Run `npm run test:all`, then look at the page, and `/design` if you touched it, at 390, 820 and 1440 px.
