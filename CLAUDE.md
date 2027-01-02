# SE Floral website

Single-page SolidJS site on a Hono Cloudflare Worker. Setup, content and launch steps are in `README.md`. Its sibling, `../../Events By Mira/Website`, shares the same structure, so carry a fix in shared code over to it: `src/server/index.ts`, `src/lib/submission.ts`, `src/lib/turnstile.ts`, `src/shared/validate.ts`, `src/components/fields.tsx`, `scripts/`.

## Rules

- Everything stated must be true. No invented reviews, counts, awards or "our past work" captions on stock photos. Reviews appear only once they are real.
- The audience is broad, and the site quietly welcomes Turkish families. Keep Turkish to short labels marked `lang="tr"`. Never announce the audience in the copy.
- One main action: "Request Flowers", always the only filled button beside it. Other links and outlined buttons lead to a part of the page, such as the bouquets.
- Keep the form short. One contact field follows the chosen reply method.
- `src/shared` runs in the browser, the prerender and the Worker, so nothing there may use `import.meta.env` or `window`.
- The security policy blocks inline styles. Use classes, not `style` attributes.
- Import Font Awesome icons by name in `Icon.tsx`. Load anything heavy or rarely used on demand.
- Confirmation emails go to an address a stranger typed. Never put free text from the form in them.
- Headings use PT Serif Bold Italic, chosen to go with the logo’s lettering. Elsie stays only for capitals printed on ribbon in the designer, so saved designs keep their look.
- The bouquet designer is turned off at the owner’s request (January 2027), but its code stays. Everything that led to it is commented out and marked `DESIGNER OFF`, and the Worker sends `/design` to the home page. Don’t link to it, delete it or turn it back on without asking. The designer rules below still hold for its code.
- The owner had the business phone number taken off the site. Don’t add one. Customers still choose how we reply, so the form keeps its text and WhatsApp options.
- Some flowers in the home page pictures come from CC BY 4.0 scans. Keep `PictureCredits` while those pictures are used.
- The designer’s live picture and saved pictures always carry the SE monogram and sefloral.com.
- Every flower picture on the home page is a render of something on the designer’s menu, and the page says so. Match each one to the words beside it.
- The hero opens with one of the three flowers people like best (roses, tulips, lilies), a different one each day, and shows the other two next. They come first in `heroes.json`. The build makes a home page for each in `/start`, and the Worker serves the day’s at `/`. Pick in `src/shared/daily.ts`, never in the browser, which would flash the wrong one.
- Links within the home page scroll there with `src/lib/motion.ts` and leave the address alone.
- `Fold.tsx` opens and closes smoothly. Use it instead of a bare `details`.
- Saved links hold `src/shared/design.ts` ids. Never rename one. If the code’s format has to change, start it with a new number and keep reading the old one.
- `src/content/availability.json` decides what customers can pick, and `designer.md` explains every choice. Update both with the menu. To drop a choice, switch it off instead of deleting it.
- The cone wrap and the cascade are drawn without a stand, so nobody expects one with them.
- The home page must not import `design.ts` or `src/designer/`, which would make every visitor download them.
- The designer’s picture must look like a photo, not a drawing. The same design and `seed` must always paint the same bouquet. The free view shows every side, so check changes up close from the front, back, sides and above: petals must not cut through each other, and nothing may float.
- The ribbon is the signature: under headings, joining the rings, across the page above the form, and tied around it.
- Sections fade into each other instead of ending in a hard edge. Parts further down come in with `data-reveal` or `data-draw`. Loose rose petals (never a shape that reads as a heart) and the hero’s tint take the color of the bouquet showing (`tone` in `heroes.json`). The page must stay complete without scripts, and still for people who prefer less motion.

## Before you finish

Run `npm run test:all`, then look at the page at 390, 820 and 1440 px.
