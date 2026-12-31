/** Draws the customer’s words, to be printed on ribbon and cards or cut out of gold. White is ink. */
import cyrillic from '../fonts/script-cyrillic.woff2?url';
import latinExtra from '../fonts/script-latin-ext.woff2?url';
import latin from '../fonts/script-latin.woff2?url';

export type Print = { text: string; /** Size in inches. */ wide: number; high: number; lines: number; /** Thicker strokes, so thin ones don’t break. */ bold?: number };

const ranges = { latin: 'U+0000-00FF, U+2000-206F', extra: 'U+0100-02BA, U+1E00-1EFF', cyrillic: 'U+0301, U+0400-045F, U+0490-0491' };
let script: Promise<unknown> | undefined;
async function fonts(text: string) {
  script ??= Promise.all(([[latin, ranges.latin], [latinExtra, ranges.extra], [cyrillic, ranges.cyrillic]] as const).map(async ([file, unicodeRange]) => {
    document.fonts.add(new FontFace('Bouquet Script', `url(${file})`, { unicodeRange }));
  }));
  await script;
  // Only the parts of a font these words need are fetched.
  await Promise.all(['Bouquet Script', 'Elsie', 'Instrument Sans'].map(name => document.fonts.load(`40px "${name}"`, text)));
}
/** Capitals look best in upright letters. Everything else is written by hand. */
function fontFor(text: string) {
  const letters = text.replace(/[^\p{L}]/gu, '');
  if (letters && letters === letters.toLocaleUpperCase('tr') && letters.length > 1 && !/\p{Script=Cyrillic}/u.test(letters)) return /[ŞĞİ]/.test(letters) ? { name: 'Instrument Sans', gap: .12, tall: 1 } : { name: 'Elsie', gap: .10, tall: 1.05 };
  return { name: 'Bouquet Script', gap: 0, tall: 1.15 };
}

export async function print({ text, wide, high, lines, bold = 0 }: Print) {
  await fonts(text);
  const scale = Math.min(180, 1400 / wide);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(wide * scale), Math.round(high * scale)];
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#000';
  paint.fillRect(0, 0, canvas.width, canvas.height);
  const { name, gap, tall } = fontFor(text);
  const size = (px: number) => { paint.font = `${px}px "${name}"`; paint.letterSpacing = `${px * gap}px`; };
  // Try every number of lines, and keep the one that lets the words be biggest.
  let best = { px: 0, rows: [text] };
  const words = text.split(/\s+/);
  for (let count = 1; count <= Math.min(lines, words.length); count++) {
    size(100);
    const goal = paint.measureText(text).width / count;
    const rows: string[] = [''];
    for (const word of words) {
      const longer = `${rows.at(-1)} ${word}`.trim();
      if (rows.at(-1) && rows.length < count && paint.measureText(longer).width > goal * 1.12) rows.push(word); else rows[rows.length - 1] = longer;
    }
    const px = Math.min(canvas.width * .92 / Math.max(...rows.map(row => paint.measureText(row).width)) * 100, canvas.height * .92 / (rows.length * tall));
    if (px > best.px) best = { px, rows };
  }
  size(best.px);
  paint.fillStyle = paint.strokeStyle = '#fff';
  paint.textAlign = 'center';
  paint.textBaseline = 'middle';
  paint.lineJoin = 'round';
  paint.lineWidth = best.px * bold;
  best.rows.forEach((row, i) => {
    const y = canvas.height / 2 + (i - (best.rows.length - 1) / 2) * best.px * tall;
    const x = canvas.width / 2 + best.px * gap / 2;
    paint.fillText(row, x, y);
    if (bold) paint.strokeText(row, x, y);
  });
  return canvas;
}
