// Saves the small pictures in the designer's menus and the bouquets at the top of the home page, photographed by the designer itself.
// Usage: node scripts/designer/thumbnails.mjs [start of a name, or hero, petals, scene, or scene:its-name]   (run again after changing looks, flowers, paper or ribbon)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { build } from 'vite';

const root = resolve(import.meta.dirname, '../..');
const folder = join(root, 'public/designer');
const wanted = process.argv[2] ?? '';
const result = await build({
  root, configFile: false, logLevel: 'error',
  build: { write: false, minify: false, assetsInlineLimit: 1e6, rollupOptions: { input: join(import.meta.dirname, 'thumbnails.ts'), output: { format: 'iife', name: 'Thumbnails' }, preserveEntrySignatures: 'strict' } },
});
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
try {
  const page = await browser.newPage();
  page.on('pageerror', error => { throw error; });
  await page.route('http://designer.test/**', async route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    return route.fulfill({ contentType: pathname.endsWith('.webp') ? 'image/webp' : 'application/octet-stream', body: await readFile(join(root, 'public', pathname)) });
  });
  await page.goto('http://designer.test/');
  await page.addScriptTag({ content: result.output[0].code });
  await mkdir(folder, { recursive: true });
  let count = 0;
  for (;;) {
    const pictures = await page.evaluate(start => Thumbnails.next(12, start), wanted);
    if (!pictures.length) break;
    await Promise.all(pictures.map(([name, data]) => sharp(Buffer.from(data.split(',')[1], 'base64')).webp({ quality: 78, alphaQuality: 85, effort: 6 }).toFile(join(folder, `${name}.webp`))));
    count += pictures.length;
  }
  if (!wanted || wanted === 'hero') {
    const heroes = [];
    for (;;) {
      const made = await page.evaluate(index => Thumbnails.hero(index, 1400), heroes.length);
      if (!made) break;
      const { picture, ...rest } = made;
      const photo = sharp(Buffer.from(picture.split(',')[1], 'base64'));
      for (const size of [1400, 800, 160]) await photo.clone().resize(size).webp({ quality: 80, alphaQuality: 100, effort: 6 }).toFile(join(root, `public/images/hero-${rest.id}-${size}.webp`));
      heroes.push(rest);
    }
    await writeFile(join(root, 'src/content/heroes.json'), `[\n${heroes.map(item => `  ${JSON.stringify(item)}`).join(',\n')}\n]\n`);
    count += heroes.length;
  }
  if (!wanted || wanted === 'petals') {
    const strip = await page.evaluate(side => Thumbnails.petals(side), 480);
    await sharp(Buffer.from(strip.split(',')[1], 'base64')).resize(480).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(join(root, 'public/images/petals.webp'));
    count++;
  }
  if (!wanted || wanted.startsWith('scene')) for (let index = 0; ; index++) {
    const made = await page.evaluate(([at, only]) => Thumbnails.scene(at, only), [index, wanted.split(':')[1] ?? '']);
    if (!made) break;
    if (!made.picture) continue;
    const photo = sharp(Buffer.from(made.picture.split(',')[1], 'base64')).flatten();
    if (made.id === 'share') await photo.jpeg({ quality: 84, mozjpeg: true }).toFile(join(root, 'public/images/share.jpg'));
    else for (const [size, end] of [[480, '-480'], [960, '-960'], [1200, '']]) await photo.clone().resize(size).webp({ quality: 80, effort: 6 }).toFile(join(root, `public/images/${made.id}${end}.webp`));
    count++;
  }
  console.log(`${count} pictures saved`);
} finally { await browser.close(); }
