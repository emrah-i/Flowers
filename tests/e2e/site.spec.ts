import { expect, test, type Locator, type Page } from '@playwright/test';
import { favorites, pickFor, shopDay, turnsFrom } from '../../src/shared/daily';
import { futureDate } from '../fixtures';

/** Measures the real position. `toBeInViewport` can report a stale answer when the computer is busy. */
const expectOnScreen = (target: Locator, message = 'fully on screen') => expect.poll(() => target.evaluate(element => {
  const { top, bottom, height } = element.getBoundingClientRect();
  return height > 0 && top >= 0 && bottom <= innerHeight;
}), message).toBe(true);

async function open(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => { if (['error', 'warning'].includes(message.type())) problems.push(message.text()); });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Send My Request' })).toBeEnabled();
  return problems;
}

async function fill(page: Page) {
  await page.getByLabel('What would you like?').selectOption('roses');
  await page.getByLabel('When do you need them?').fill(futureDate());
  await page.getByLabel('Your name').fill('Ayşe Demir');
  await page.getByLabel('Mobile number').fill('(301) 555-0123');
}

test('loads cleanly and fits every screen width', async ({ page }) => {
  const problems = await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fresh Flowers, Tied by Hand');
  for (const width of [320, 390, 620, 768, 900, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBe(0);
    const logo = page.getByRole('banner').getByRole('img', { name: 'SE Floral' });
    expect(await logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth / image.naturalHeight / (image.width / image.height)), `logo shape at ${width}px`).toBeCloseTo(1, 1);
    expect(await page.getByRole('banner').evaluate(header => {
      const row = header.firstElementChild!;
      const edge = row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight);
      return [...header.querySelectorAll('.button')].filter(button => button.getBoundingClientRect().right > edge + 1 || button.clientHeight > 46).length;
    }), `header buttons fit at ${width}px`).toBe(0);
  }
  expect(problems).toEqual([]);
});

test('keeps the main button on the first screen', async ({ page, isMobile }) => {
  await open(page);
  const button = page.locator('#hero-actions .button-primary');
  await expectOnScreen(button);
  if (isMobile) return;
  for (const [width, height] of [[1024, 768], [1366, 640], [1920, 900], [2560, 1200]]) {
    await page.setViewportSize({ width, height });
    await expectOnScreen(button, `${width}x${height}`);
  }
});

/** The bouquets in the hero, in the order they take turns today. */
async function lineup(page: Page) {
  const names = await page.locator('.hero-picks button').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')!));
  const first = Number(await page.locator('.hero').getAttribute('data-first'));
  return turnsFrom(first).map(index => names[index]);
}
const showing = (page: Page, name: string, timeout = 5000) => expect(page.locator('.hero-bouquet.active')).toHaveAttribute('alt', name, { timeout });

test('the hero opens with the bouquet of the day', async ({ page }) => {
  const problems = await open(page);
  const names = await lineup(page);
  await showing(page, names[0]);
  // Whichever one opens, the three favorites come first.
  expect(names.slice(0, favorites).sort()).toEqual(['Lily Bouquet', 'Long-Stem Roses', 'Tulip Bouquet']);
  // The page arrives with it, so no other bouquet flashes first.
  const html = await (await page.request.get('/')).text();
  expect(html).toContain(`data-first="${pickFor(shopDay())}"`);
  expect(problems).toEqual([]);
});

test('the hero shows another bouquet and requests it', async ({ page }) => {
  const problems = await open(page);
  const pick = page.getByRole('button', { name: 'Flower Basket' });
  await pick.click();
  await expect(pick).toHaveAttribute('aria-pressed', 'true');
  await showing(page, 'Flower Basket');
  await expect(page.locator('.hero-bouquet.active')).toHaveCSS('opacity', '1');
  await expect(page.locator('.hero-names p.active')).toContainText('From $');
  expect(problems).toEqual([]);
  await page.locator('.hero').getByRole('link', { name: 'Request this Flower Basket' }).click();
  await expect(page.getByLabel('What would you like?')).toHaveValue('basket');
});

test('the hero moves on by itself, and waits longer on a bouquet someone chooses', async ({ page }) => {
  await open(page);
  const names = await lineup(page);
  await showing(page, names[1], 12_000);
  await expect(page.locator('.hero-bouquet.active')).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: names[4] }).click();
  await showing(page, names[4]);
  // Longer than the usual turn, and still here.
  await page.waitForTimeout(6000);
  await showing(page, names[4]);
  await showing(page, names[5]);
});

test('the hero stays still for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.waitForTimeout(6000);
  await showing(page, (await lineup(page))[0]);
});

test('a bouquet card fills in the form', async ({ page }) => {
  await open(page);
  await page.locator('.bouquets').getByRole('link', { name: 'Request this Rose Box' }).click();
  await expect(page.getByLabel('What would you like?')).toHaveValue('rose-box');
  await expect(page.locator('.field-hint')).toHaveText('From $140');
  await expectOnScreen(page.locator('.field-hint'));
});

test('people with their own idea are taken to the form', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'Tell Us Your Idea' }).click();
  await expect(page.getByLabel('What would you like?')).toHaveValue('other');
  await expectOnScreen(page.getByLabel('What would you like?'));
});

test('designer links lead home, and no designer link or phone number shows', async ({ page }) => {
  await page.goto('/design?d=1.box.1');
  await expect(page).toHaveURL(/:\d+\/$/);
  await open(page);
  await expect(page.locator('a[href*="/design"], a[href^="tel:"]')).toHaveCount(0);
  // The pictures use scans that must be credited.
  await expect(page.locator('.picture-credits li')).toHaveCount(9);
});

test('asks for a ZIP code only for delivery', async ({ page }) => {
  await open(page);
  await expect(page.getByLabel('Delivery ZIP')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Delivery' }).check({ force: true });
  await expect(page.getByLabel('Delivery ZIP')).toBeVisible();
});

test('shows what to fix and moves to the first problem', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Send My Request' }).click();
  await expect(page.getByLabel('What would you like?')).toBeFocused();
  await expect(page.locator('.field-error')).toHaveCount(4);
  await page.getByLabel('What would you like?').selectOption('roses');
  await expect(page.locator('.field-error')).toHaveCount(3);
});

test('sends a request and confirms it', async ({ page }) => {
  await open(page);
  await fill(page);
  const request = page.waitForRequest('**/api/inquiries');
  await page.getByRole('button', { name: 'Send My Request' }).click();
  expect((await request).postDataJSON()).toMatchObject({ item: 'roses', receive: 'pickup', method: 'text', contact: '(301) 555-0123' });
  await expect(page.getByRole('heading', { name: 'Preview Request Accepted' })).toBeFocused();
  await page.getByRole('button', { name: 'Send Another Request' }).click();
  await expect(page.getByLabel('Your name')).toHaveValue('');
});

test('keeps the details and the same key when a send fails', async ({ page }) => {
  await open(page);
  const keys: string[] = [];
  await page.route('**/api/inquiries', route => {
    keys.push(route.request().postDataJSON().key);
    return keys.length === 1 ? route.abort() : route.continue();
  });
  await fill(page);
  await page.getByRole('button', { name: 'Send My Request' }).click();
  await expect(page.getByRole('alert')).toContainText('couldn’t reach the server');
  await expect(page.getByLabel('Your name')).toHaveValue('Ayşe Demir');
  await page.getByRole('button', { name: 'Send My Request' }).click();
  await expect(page.locator('#request-sent')).toBeVisible();
  expect(keys[0]).toBe(keys[1]);
});

test('shows the bottom button on phones only between the hero and the form', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await open(page);
  const bar = page.locator('.mobile-bar');
  await expect(bar).not.toHaveAttribute('data-visible');
  await page.locator('.bouquet:nth-child(4)').scrollIntoViewIfNeeded();
  await expect(bar).toHaveAttribute('data-visible');
  await page.locator('.request-card').scrollIntoViewIfNeeded();
  await expect(bar).not.toHaveAttribute('data-visible');
});

test('answers open and close smoothly, one at a time', async ({ page }) => {
  await open(page);
  const [first, second] = [page.locator('.faq details').nth(0), page.locator('.faq details').nth(1)];
  const height = (fold: Locator) => fold.locator('.fold-body').evaluate(body => body.getBoundingClientRect().height);
  await first.scrollIntoViewIfNeeded();
  /** Every height the answer passes through, frame by frame. */
  const heights = (toOpen: boolean) => first.evaluate(async (box, opening) => {
    const body = box.querySelector('.fold-body')!;
    const seen = new Set<number>();
    box.querySelector('summary')!.click();
    for (const start = performance.now(); performance.now() - start < 700;) {
      seen.add(Math.round(body.getBoundingClientRect().height));
      await new Promise(requestAnimationFrame);
    }
    return { steps: seen.size, open: (box as HTMLDetailsElement).open === opening };
  }, toOpen);
  const opened = await heights(true);
  expect(opened.open).toBe(true);
  expect(opened.steps).toBeGreaterThan(4);
  await second.locator('summary').click();
  await expect(first).not.toHaveAttribute('open');
  await expect.poll(() => height(second)).toBeGreaterThan(40);
  await second.locator('summary').click();
  await expect(second).not.toHaveAttribute('open');
  await first.locator('summary').click();
  await expect.poll(() => height(first)).toBeGreaterThan(40);
  const closed = await heights(false);
  expect(closed.open).toBe(true);
  expect(closed.steps).toBeGreaterThan(4);
});

test('links on the page scroll there without changing the address', async ({ page, isMobile }) => {
  await open(page);
  const link = isMobile ? page.locator('#hero-actions').getByRole('link', { name: 'Request Flowers' }) : page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Questions' });
  const target = page.locator(isMobile ? '#request' : '#questions');
  await link.click();
  await expect.poll(() => target.evaluate(section => Math.abs(section.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - parseFloat(getComputedStyle(section).scrollMarginTop)))).toBeLessThan(3);
  await expect(target).toBeFocused();
  expect(new URL(page.url()).hash).toBe('');
  // A link from another page still lands in the right place.
  await page.goto('/nothing-here');
  await page.goto('/#request');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#request')).toBeInViewport();
});

test('ribbons draw themselves as they come into view', async ({ page }) => {
  await open(page);
  const ribbon = page.locator('#questions .ribbon-underline');
  const undrawn = () => ribbon.locator('path').evaluate(path => parseFloat(getComputedStyle(path).strokeDashoffset));
  expect(await undrawn()).toBeGreaterThan(1);
  await page.locator('#questions').evaluate(section => section.scrollIntoView({ behavior: 'instant', block: 'start' }));
  await expect.poll(undrawn).toBe(0);
});

test('parts fade in as they come into view, and nothing stays hidden', async ({ page }) => {
  await open(page);
  const card = page.locator('.bouquet').last();
  await expect(card).toHaveCSS('opacity', '0');
  await card.evaluate(element => element.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await expect(card).toHaveCSS('opacity', '1');
  for (const part of await page.locator('[data-reveal], [data-draw]').all()) {
    await part.evaluate(element => element.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await expect(part).not.toHaveClass(/waiting/);
  }
  await expect(page.locator('.waiting')).toHaveCount(0);
});

test('shows everything at once, without petals, to people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.waiting')).toHaveCount(0);
  await expect(page.locator('.petals').first()).toBeHidden();
  await expect(page.locator('.bouquet').last()).toHaveCSS('opacity', '1');
});

test('shows a real 404 page', async ({ page }) => {
  expect((await page.goto('/nothing-here'))?.status()).toBe(404);
  await page.getByRole('link', { name: 'Back to the Flowers' }).click();
  await expect(page).toHaveURL('/');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('still shows the prices, answers and email address', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.bouquet-price', { hasText: 'From $195' })).toBeVisible();
    await page.getByText('How do I pay?').click();
    await expect(page.getByText('Not on this site.')).toBeVisible();
    await expect(page.locator('noscript p')).toContainText('This form needs JavaScript.');
  });
});

test('opening the privacy note moves nothing else in the footer', async ({ page }) => {
  await open(page);
  for (const width of [320, 390, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const places = () => page.locator('.site-footer').evaluate(footer => [...footer.querySelectorAll('.footer-brand, ul, .copyright, summary')].map(item => {
      const [a, b] = [item.getBoundingClientRect(), footer.getBoundingClientRect()];
      return [Math.round(a.left - b.left), Math.round(a.top - b.top)];
    }));
    const before = await places();
    await page.getByText('How we use your details').click();
    await expect(page.locator('.privacy p')).toBeVisible();
    expect(await places(), `${width}px`).toEqual(before);
    await page.getByText('How we use your details').click();
  }
});
