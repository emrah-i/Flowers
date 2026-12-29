// Usage: npm run photos:prepare -- /folder/of/photos
// Name each source photo after an id in src/content/photos.json (for example rose-box.jpg).
// Writes 480, 960 and full-width WebP files and records the real dimensions.
import { execFile } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join, parse, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const [inputDirectory] = process.argv.slice(2);
if (!inputDirectory) {
  console.error('Usage: npm run photos:prepare -- /folder/of/photos');
  process.exit(1);
}

const maxWidth = 1600;
const contentFile = new URL('../src/content/photos.json', import.meta.url);
const output = resolve(import.meta.dirname, '../public/images');
const photos = JSON.parse(await readFile(contentFile, 'utf8'));
const sources = new Map((await readdir(resolve(inputDirectory)))
  .filter(name => /\.(jpe?g|png|webp)$/i.test(name))
  .map(name => [parse(name).name, join(resolve(inputDirectory), name)]));

async function prepare([id, source]) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', source]);
  const [sourceWidth, sourceHeight] = stdout.trim().split('x').map(Number);
  const full = Math.min(maxWidth, sourceWidth);
  for (const [width, quality, suffix] of [[480, 74, '-480'], [960, 74, '-960'], [full, 76, '']]) {
    if (suffix && width >= full) continue;
    await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', source, '-vf', `scale=${width}:-2`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', join(output, `${id}${suffix}.webp`)]);
  }
  photos[id].width = full;
  photos[id].height = Math.round(full * sourceHeight / sourceWidth / 2) * 2;
  return id;
}

const jobs = [...sources].filter(([id]) => photos[id]);
const skipped = [...sources.keys()].filter(id => !photos[id]);
const done = [];
await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, async () => {
  for (let job; (job = jobs.shift());) done.push(await prepare(job));
}));
await writeFile(contentFile, `${JSON.stringify(photos, null, 2)}\n`);
console.log(`Prepared ${done.length} photos.${skipped.length ? ` Skipped names not in photos.json: ${skipped.join(', ')}.` : ''}`);
