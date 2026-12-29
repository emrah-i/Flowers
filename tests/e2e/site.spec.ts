import { expect, test, type Locator, type Page } from '@playwright/test';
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
    expect((await page.getByRole('banner').getByText('Flowers by Salvi').boundingBox())!.height, `name on one line at ${width}px`).toBeLessThan(40);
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

test('a bouquet card fills in the form', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'Request this Rose Box' }).click();
  await expect(page.getByLabel('What would you like?')).toHaveValue('rose-box');
  await expect(page.locator('.field-hint')).toHaveText('From $140');
  await expectOnScreen(page.locator('.field-hint'));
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

test('shows a real 404 page', async ({ page }) => {
  expect((await page.goto('/nothing-here'))?.status()).toBe(404);
  await page.getByRole('link', { name: 'Back to the Flowers' }).click();
  await expect(page).toHaveURL('/');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('still shows the prices, answers and email address', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('From $195')).toBeVisible();
    await page.getByText('How do I pay?').click();
    await expect(page.getByText('Not on this site.')).toBeVisible();
    await expect(page.locator('noscript p')).toContainText('This form needs JavaScript.');
  });
});
