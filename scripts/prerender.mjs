import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';

const preview = process.argv.includes('--preview');
const build = new URL('../dist/', import.meta.url);
const output = new URL('client/', build);
const { renderPage, startPages } = await import(new URL('server/entry-server.js', build).href);
const template = await readFile(new URL('index.html', output), 'utf8');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Only the two Latin fonts used above the fold are worth preloading.
const fonts = (await readdir(new URL('assets/', output))).filter(name => /^(heading|body)-latin-(?!ext)[^.]*\.woff2$/.test(name));
const token = preview ? '' : process.env.FLOWERS_ANALYTICS_TOKEN?.trim();
const analytics = token
  ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${escape(JSON.stringify({ token }))}"></script>`
  : '';

const listed = [];
await mkdir(new URL('start/', output), { recursive: true });
for (const [path, file, firstHero] of [['/', 'index.html'], /* DESIGNER OFF: ['/design', 'design.html'], */ ['/404', '404.html'], ...startPages.map((start, index) => ['/', `${start.slice(1)}.html`, index])]) {
  const page = renderPage(path, firstHero);
  const head = [
    `<meta name="description" content="${escape(page.description)}" />`,
    page.canonical && `<link rel="canonical" href="${escape(page.canonical)}" />`,
    page.noindex && '<meta name="robots" content="noindex, nofollow" />',
    ...page.preload.map(image => `<link rel="preload" as="image" imagesrcset="${escape(image.srcset)}" imagesizes="${escape(image.sizes)}"${image.media ? ` media="${escape(image.media)}"` : ''} fetchpriority="high" />`),
    ...fonts.map(name => `<link rel="preload" href="/assets/${name}" as="font" type="font/woff2" crossorigin />`),
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escape(page.siteName)}" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    page.canonical && `<meta property="og:url" content="${escape(page.canonical)}" />`,
    page.image && `<meta property="og:image" content="${escape(page.image)}" />`,
    page.image && `<meta property="og:image:alt" content="${escape(page.imageAlt)}" />`,
    page.image && '<meta name="twitter:card" content="summary_large_image" />',
    page.schema && `<script type="application/ld+json">${JSON.stringify(page.schema).replaceAll('<', '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace('<!--page-head-->', () => head)
    .replace('<!--hydration-script-->', () => page.hydration)
    .replace('<!--web-analytics-->', () => analytics)
    .replace('<!--app-html-->', () => page.html);
  await writeFile(new URL(file, output), html);
  if (!page.noindex && firstHero === undefined) listed.push(page.canonical);
}

await writeFile(new URL('robots.txt', output), listed.length
  ? `User-agent: *\nDisallow: /api/\nSitemap: ${new URL('/sitemap.xml', listed[0]).href}\n`
  : 'User-agent: *\nDisallow: /\n');
await writeFile(new URL('sitemap.xml', output), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${listed.map(url => `<url><loc>${escape(url)}</loc></url>`).join('')}</urlset>\n`);
