import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { futureDate } from '../fixtures';

/** WebKit complains about a style that Playwright adds while it takes a screenshot, so messages are ignored for that moment. */
const posing = new Set<Page>();
/** Waits for the finished picture. Slower machines get more time. */
const drawn = (page: Page) => expect(page.locator('.d-picture[data-ready]')).toBeVisible({ timeout: 15_000 });

async function open(page: Page, path = '/design') {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  // Some test browsers draw without a graphics card and say so. That isn’t the page’s doing.
  page.on('console', message => { if (!posing.has(page) && ['error', 'warning'].includes(message.type()) && !/GPU stall|GL Driver|software WebGL|swiftshader/i.test(message.text())) problems.push(message.text()); });
  await page.goto(path);
  await drawn(page);
  return problems;
}
const step = (page: Page, name: string) => page.getByRole('navigation', { name: 'Steps' }).getByRole('button', { name }).click();
const picture = (page: Page) => page.getByRole('img', { name: /^Your design/ });
/** The finished picture, as a small grid of brightness, and how much it varies. An empty picture barely varies. */
async function paint(page: Page) {
  await drawn(page);
  // Let the old picture fade away.
  await page.waitForTimeout(400);
  posing.add(page);
  const shot = await picture(page).screenshot();
  await page.waitForTimeout(100);
  posing.delete(page);
  const small = await sharp(shot).greyscale().resize(24, 24, { fit: 'fill' }).raw().toBuffer();
  const mean = small.reduce((sum, value) => sum + value, 0) / small.length;
  return { grid: small, spread: Math.sqrt(small.reduce((sum, value) => sum + (value - mean) ** 2, 0) / small.length) };
}
const apart = (a: Buffer, b: Buffer) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;
const example = () => sharp({ create: { width: 2400, height: 1800, channels: 3, background: '#c84b6a' } }).png().toBuffer().then(buffer => ({ name: 'inspiration.png', mimeType: 'image/png', buffer }));

test('opens from the home page, which doesn’t download it', async ({ page }) => {
  const files: string[] = [];
  page.on('request', request => files.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Send My Request' })).toBeEnabled();
  const link = page.locator('.design-own').getByRole('link', { name: 'Design Your Own Bouquet' });
  await link.scrollIntoViewIfNeeded();
  expect(files.filter(url => /designer/i.test(url))).toEqual([]);
  await link.click();
  await expect(page).toHaveURL(/\/design$/);
  await expect(page.locator('.d-picture[data-ready]')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('draws a bouquet and fits every screen width in every step', async ({ page }) => {
  const problems = await open(page);
  expect((await paint(page)).spread).toBeGreaterThan(12);
  await expect(page.getByText('This is a computer render, not a photo.').first()).toBeVisible();
  for (const name of ['Type', 'Flowers', 'Greens', 'Wrap', 'Details', 'Request']) {
    await step(page, name);
    for (const width of [320, 390, 620, 768, 900, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${name} at ${width}px`).toBe(0);
    }
  }
  expect(problems).toEqual([]);
});

test('every kind of bouquet loads and looks different', async ({ page }) => {
  const problems = await open(page);
  const seen = [(await paint(page)).grid];
  for (const name of ['Grand Dome', 'Single Stem', 'Flower Box', 'Flower Basket', 'Vase Arrangement', 'Round Bridal', 'Cascade', 'Arm Bouquet', 'Boutonniere', 'Wrist Corsage']) {
    await page.getByRole('radio', { name: new RegExp(`^${name}`) }).check();
    await expect(picture(page)).toHaveAccessibleName(new RegExp(name));
    await expect.poll(async () => Math.min(...await paint(page).then(({ grid }) => seen.map(other => apart(grid, other)))), name).toBeGreaterThan(2);
    seen.push((await paint(page)).grid);
  }
  expect(problems).toEqual([]);
});

test('shows the bouquet from the side and from above', async ({ page }) => {
  await open(page);
  const side = await paint(page);
  await page.getByRole('radio', { name: 'Above', exact: true }).check();
  await expect(picture(page)).toHaveAccessibleName(/from above/);
  await expect.poll(async () => apart((await paint(page)).grid, side.grid)).toBeGreaterThan(4);
  await page.getByRole('radio', { name: 'Side', exact: true }).check();
  await expect(picture(page)).toHaveAccessibleName(/from the side/);
  await expect.poll(async () => apart((await paint(page)).grid, side.grid)).toBeLessThan(1);
});

test('turns and zooms in the free view', async ({ page }) => {
  const problems = await open(page);
  const side = await paint(page);
  await page.getByRole('radio', { name: 'Free', exact: true }).check();
  await expect(picture(page)).toHaveAccessibleName(/from any side/);
  await expect.poll(async () => apart((await paint(page)).grid, side.grid)).toBeGreaterThan(1);
  const first = await paint(page);
  const box = (await picture(page).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 20, { steps: 6 });
  await page.mouse.up();
  // Dragging turns the bouquet. It must not count as tapping a flower.
  await expect(page.getByRole('heading', { name: 'What Are You Making?' })).toBeVisible();
  await expect.poll(async () => apart((await paint(page)).grid, first.grid)).toBeGreaterThan(1.5);
  const turned = await paint(page);
  await expect(page.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => apart((await paint(page)).grid, turned.grid)).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await expect.poll(async () => apart((await paint(page)).grid, turned.grid)).toBeLessThan(1);
  await page.getByRole('radio', { name: 'Side', exact: true }).check();
  await expect.poll(async () => apart((await paint(page)).grid, side.grid)).toBeLessThan(1);
  expect(problems).toEqual([]);
});

test('signs the live picture in every view', async ({ page }) => {
  await open(page);
  for (const name of ['Side', 'Above', 'Free']) {
    await page.getByRole('radio', { name, exact: true }).check();
    await expect(page.locator('.d-mark')).toBeVisible();
    await expect(page.locator('.d-mark')).toHaveText('sefloral.com');
  }
});

test('writes on the flowers, the ribbon and the card', async ({ page }) => {
  const problems = await open(page);
  await page.getByRole('radio', { name: /^Grand Dome/ }).check();
  await page.getByRole('radio', { name: '100', exact: true }).check();
  await step(page, 'Details');
  await page.getByRole('checkbox', { name: 'Message card' }).check();
  await expect(page.getByLabel('What should the card say?')).toHaveValue('For you');
  await page.getByRole('checkbox', { name: 'Crown' }).check();
  await page.getByRole('radio', { name: 'Silver' }).check();
  await page.getByLabel('Letters or numbers in baby’s breath').pressSequentially('eva!');
  await page.getByRole('button', { name: 'Add a heart' }).click();
  await expect(page.getByLabel('Letters or numbers in baby’s breath')).toHaveValue('EVA♥');
  await page.getByLabel('Printed on a ribbon').fill('İyi ki doğdun Ayşe');
  await expect(picture(page)).toHaveAccessibleName(/Letters: “EVA♥”.*Printed ribbon: “İyi ki doğdun Ayşe”.*silver crown.*Card says: “For you”/);
  await paint(page);
  // The link brings the words back, and another kind of bouquet has no place for them.
  await page.reload();
  await step(page, 'Request');
  await expect(page.getByText('“İyi ki doğdun Ayşe”')).toBeVisible();
  await step(page, 'Type');
  await page.getByRole('radio', { name: /^Posy/ }).check();
  await expect(picture(page)).not.toHaveAccessibleName(/EVA|Ayşe/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(picture(page)).toHaveAccessibleName(/EVA/);
  expect(problems).toEqual([]);
});

test('sizes the ribbon, shapes the box and counts the extras', async ({ page }) => {
  const problems = await open(page);
  await page.getByRole('radio', { name: /^Flower Box/ }).check();
  await step(page, 'Box');
  await paint(page);
  const classic = (await paint(page)).grid;
  await page.getByRole('radio', { name: 'Extra wide' }).check();
  await expect(picture(page)).toHaveAccessibleName(/extra wide satin/);
  await expect.poll(async () => apart((await paint(page)).grid, classic)).toBeGreaterThan(.5);
  await page.getByRole('radio', { name: 'Heart', exact: true }).check();
  await expect(picture(page)).toHaveAccessibleName(/Box: Heart/);
  await step(page, 'Details');
  await page.getByRole('checkbox', { name: 'Butterflies' }).check();
  await page.getByRole('button', { name: 'More butterflies' }).click();
  await page.getByRole('checkbox', { name: 'Word topper' }).check();
  await page.getByRole('radio', { name: 'I Love You' }).check();
  await page.getByRole('checkbox', { name: 'Teddy bear' }).check();
  await expect(picture(page)).toHaveAccessibleName(/4 gold butterflies, gold “I Love You” topper.*Gifts: Teddy bear/);
  await step(page, 'Flowers');
  await page.getByLabel('Or from a star sign').selectOption({ label: 'Leo, July 23 to August 22' });
  await expect(picture(page)).toHaveAccessibleName(/sunflowers.*4 gold butterflies/);
  await page.getByRole('radio', { name: 'Four', exact: true }).check();
  await expect(picture(page)).toHaveAccessibleName(/Fourth flower/);
  // Changing the flowers means it is no longer that sign’s bouquet.
  await expect(page.getByLabel('Or from a star sign')).toHaveValue('');
  await paint(page);
  expect(problems).toEqual([]);
});

test('shapes, colors and ties a basket', async ({ page }) => {
  const problems = await open(page);
  await page.getByRole('radio', { name: /^Flower Basket/ }).check();
  await page.getByRole('radio', { name: 'Large', exact: true }).check();
  await step(page, 'Basket');
  let before = (await paint(page)).grid;
  const change = async (name: string, says: RegExp) => {
    await page.getByRole('radio', { name, exact: true }).check();
    await expect(picture(page)).toHaveAccessibleName(says);
    await expect.poll(async () => apart((await paint(page)).grid, before), name).toBeGreaterThan(.3);
    before = (await paint(page)).grid;
  };
  await change('Oval', /Basket: Oval/);
  await change('Braided seagrass', /braided seagrass/);
  await change('Dark brown', /dark brown/);
  await change('Tissue around the rim', /tissue/);
  await change('On the handle', /on the handle/);
  // Without a tall handle there is only one place for the ribbon.
  await page.getByRole('radio', { name: 'No handle' }).check();
  await expect(page.getByRole('group', { name: 'Where should the ribbon go?' })).toBeHidden();
  await expect(picture(page)).not.toHaveAccessibleName(/on the handle/);
  // The link brings the basket back.
  await page.reload();
  await expect(picture(page)).toHaveAccessibleName(/Basket: Oval.*dark brown/);
  expect(problems).toEqual([]);
});

test('wraps with a round edge or a pointed one', async ({ page }) => {
  const problems = await open(page);
  await step(page, 'Wrap');
  await expect(page.getByRole('radio', { name: 'Pointed' })).toBeChecked();
  const pointed = (await paint(page)).grid;
  await page.getByRole('radio', { name: 'Round', exact: true }).check();
  await expect(picture(page)).toHaveAccessibleName(/smooth round edge/);
  await expect.poll(async () => apart((await paint(page)).grid, pointed)).toBeGreaterThan(2);
  await page.getByRole('radio', { name: 'Woven tweed' }).check();
  await expect(picture(page)).toHaveAccessibleName(/tweed.*smooth round edge/);
  // Without paper there is no edge to choose.
  await page.getByRole('radio', { name: 'No paper' }).check();
  await expect(page.getByRole('radio', { name: 'Pointed' })).toBeHidden();
  await paint(page);
  expect(problems).toEqual([]);
});

/** Picks one choice after another, and checks that the words and the picture both follow. */
function changer(page: Page) {
  let before: Buffer;
  const start = async () => { before = (await paint(page)).grid; };
  const to = async (name: string, says: RegExp, group?: string) => {
    await (group ? page.getByRole('group', { name: group }) : page).getByRole('radio', { name, exact: true }).check();
    await expect(picture(page)).toHaveAccessibleName(says);
    await expect.poll(async () => apart((await paint(page)).grid, before), name).toBeGreaterThan(.1);
    await start();
  };
  return { start, to };
}
test('folds the paper and adds a frill', async ({ page }) => {
  const problems = await open(page);
  const change = changer(page);
  await step(page, 'Wrap');
  await change.start();
  await change.to('Layered fan', /layered fan/);
  await change.to('Pleated', /pleated all around/);
  await change.to('Ruffled', /ruffled edge/);
  await change.to('Tulle ruffle', /tulle ruffle inside/);
  await change.to('Newspaper print', /Newspaper print/);
  // Newspaper comes in one color.
  await expect(page.getByRole('group', { name: /^Paper color/ })).toBeHidden();
  await change.to('Lace', /lace, long tails/, 'Ribbon');
  await change.to('Double bow', /double bow/);
  // This many stems don’t fit in a cone.
  await expect(page.getByRole('radio', { name: 'Cone', exact: true })).toBeHidden();
  await page.reload();
  await expect(picture(page)).toHaveAccessibleName(/ruffled edge, tulle ruffle inside/);
  expect(problems).toEqual([]);
});

test('changes the vase and the box', async ({ page }) => {
  const problems = await open(page);
  const change = changer(page);
  await page.getByRole('radio', { name: /^Vase Arrangement/ }).check();
  await step(page, 'Vase');
  await change.start();
  await change.to('Cube', /Vase: Cube, clear glass/);
  await change.to('Black ceramic', /Vase: Cube, black ceramic/);
  await page.getByRole('radio', { name: 'Mason jar' }).check();
  await expect(picture(page)).toHaveAccessibleName(/Vase: Mason jar, clear glass/);
  await step(page, 'Type');
  await page.getByRole('radio', { name: /^Flower Box/ }).check();
  await step(page, 'Box');
  await change.start();
  await change.to('Long and low', /Box: Long and low/);
  await change.to('Natural wood', /natural wood/);
  await change.to('Flower bag', /Box: Flower bag/);
  await expect(page.getByRole('radio', { name: 'Natural wood' })).toBeHidden();
  expect(problems).toEqual([]);
});

test('keeps the design in the address, and undo goes back', async ({ page }) => {
  await open(page);
  await step(page, 'Flowers');
  await page.getByRole('button', { name: /Red Roses/ }).click();
  await expect(page).toHaveURL(/rose_red_/);
  await page.getByRole('radio', { name: 'White', exact: true }).check();
  await expect(page).toHaveURL(/rose_white_/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page).toHaveURL(/rose_red_/);
  await page.getByRole('button', { name: 'More: Rose' }).click();
  const count = await page.getByLabel('Rose stems').textContent();
  await page.reload();
  await expect(picture(page)).toHaveAccessibleName(new RegExp(`Main flower: ${count} red roses`));
});

test('tapping a flower in the picture opens its choices', async ({ page }) => {
  await open(page);
  const box = (await picture(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * .34);
  await expect(page.getByRole('heading', { name: 'Choose the Flowers' })).toBeFocused();
});

test('explains a broken link and starts fresh', async ({ page }) => {
  await open(page, '/design?d=nope');
  await expect(page.getByRole('status').filter({ hasText: 'That link didn’t open' })).toBeVisible();
});

test('says so when the flowers can’t load', async ({ page }) => {
  await page.route('**/designer/flowers/*', route => route.abort());
  await page.goto('/design');
  await expect(page.getByText('The picture didn’t load.')).toBeVisible();
});

test('saves a picture', async ({ page }) => {
  await open(page);
  await step(page, 'Request');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save Picture' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('my-bouquet.jpg');
  // The band along the bottom carries the address in white.
  const { data, info } = await sharp(await file.path()).extract({ left: 190, top: 1235, width: 360, height: 64 }).greyscale().raw().toBuffer({ resolveWithObject: true });
  expect(data.filter(value => value > 220).length / (info.width * info.height)).toBeGreaterThan(.12);
  await expect(page.getByText('Picture saved.')).toBeVisible();
  // It leaves by itself.
  await expect(page.getByText('Picture saved.')).toBeHidden({ timeout: 7000 });
});

test('sends the design and an example photo with the request', async ({ page }) => {
  const problems = await open(page);
  await step(page, 'Request');
  await page.getByLabel(/^Example photo/).setInputFiles({ name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await expect(page.getByRole('alert')).toContainText('We couldn’t open that photo');
  await page.getByLabel(/^Example photo/).setInputFiles(await example());
  await expect(page.getByRole('img', { name: 'Your example' })).toBeVisible();
  await page.getByLabel('When do you need them?').fill(futureDate());
  await page.getByLabel('Your name').fill('Ayşe Demir');
  await page.getByLabel('Mobile number').fill('(301) 555-0123');
  const request = page.waitForRequest('**/api/inquiries');
  await page.getByRole('button', { name: 'Send My Request' }).click();
  const body = (await request).postDataJSON();
  expect(body).toMatchObject({ item: 'custom', design: expect.stringMatching(/^1\.wrapped\./), photo: expect.stringMatching(/^\/9j\//) });
  // Made smaller before it leaves the phone.
  const { width, format } = await sharp(Buffer.from(body.photo, 'base64')).metadata();
  expect({ width, format }).toEqual({ width: 1600, format: 'jpeg' });
  await expect(page.getByRole('heading', { name: 'Preview Request Accepted' })).toBeFocused();
  expect(problems).toEqual([]);
});

test('the home page form takes an example photo too, and lets go of it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Send My Request' })).toBeEnabled();
  await page.getByLabel(/^Example photo/).setInputFiles(await example());
  await expect(page.getByRole('img', { name: 'Your example' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove the photo' }).click();
  await expect(page.getByRole('img', { name: 'Your example' })).toBeHidden();
});

test('remembers the chosen view on this device', async ({ page }) => {
  const problems = await open(page);
  await expect(page.getByRole('radio', { name: 'Side', exact: true })).toBeChecked();
  for (const name of ['Free', 'Above', 'Side']) {
    await page.getByRole('radio', { name, exact: true }).check();
    await page.reload();
    await drawn(page);
    await expect(page.getByRole('radio', { name, exact: true })).toBeChecked();
  }
  expect(problems).toEqual([]);
});
