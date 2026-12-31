/** Loads the flowers: real ones scanned from every side, and a few modeled petal by petal. */
import { petals } from '../tint';
import { colors, type ColorId } from '../../shared/design';
import type { Shape } from './engine';
import list from './flowers.json';

export type Mesh = keyof typeof list;
export type Loaded = { full: Shape; light: Shape; picture: ImageBitmap };

const linear = (value: number) => value <= 10.31 ? value / 3294.6 : ((value / 255 + .055) / 1.055) ** 2.4;
export const toLinear = (hex: string) => [1, 3, 5].map(at => linear(parseInt(hex.slice(at, at + 2), 16))) as [number, number, number];

export const colorIds = Object.keys(colors) as ColorId[];
/** One row of 256 tones for each petal color. */
export function colorRows() {
  const rows = new Float32Array(colorIds.length * 768);
  colorIds.forEach((id, row) => petals(colors[id].tones).forEach((value, i) => { rows[row * 768 + i] = linear(value); }));
  return rows;
}

/** Undoes scripts/designer/flowers/pack.mjs: each run of numbers is stored as small steps, low bytes first. */
export function unpack(name: Mesh, bytes: Uint8Array): Pick<Loaded, 'full' | 'light'> {
  const [count, faces, lightFaces, reach] = list[name];
  let from = 0;
  const run = <T extends Float32Array | Uint16Array>(into: T, set: (value: number, i: number) => void, length: number) => {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const packed = bytes[from + i] | bytes[from + length + i] << 8;
      last = last + (packed >> 1 ^ -(packed & 1)) & 0xffff;
      set(last, i);
    }
    from += length * 2;
    return into;
  };
  const [position, uv, normal] = [new Float32Array(count * 3), new Float32Array(count * 2), new Float32Array(count * 3)];
  for (let axis = 0; axis < 3; axis++) run(position, (value, i) => { position[i * 3 + axis] = (value << 16 >> 16) / 32000 * reach; }, count);
  for (let axis = 0; axis < 2; axis++) run(uv, (value, i) => { uv[i * 2 + axis] = value / 32000; }, count);
  let [x, y] = [0, 0];
  for (let i = 0; i < count; i++) {
    x = x + bytes[from + i] & 255; y = y + bytes[from + count + i] & 255;
    let [a, b] = [(x << 24 >> 24) / 127, (y << 24 >> 24) / 127];
    const c = 1 - Math.abs(a) - Math.abs(b);
    if (c < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
    const long = Math.hypot(a, b, c) || 1;
    normal.set([a / long, b / long, c / long], i * 3);
  }
  from += count * 2;
  const index = (length: number) => { const into = new Uint16Array(length); return run(into, (value, i) => { into[i] = value; }, length); };
  const [full, light] = [index(faces * 3), index(lightFaces * 3)];
  return { full: { position, normal, uv, index: full }, light: { position, normal, uv, index: light } };
}

const loading = new Map<Mesh, Promise<Loaded>>();
export function load(name: Mesh) {
  let wanted = loading.get(name);
  if (!wanted) {
    const get = async (file: string) => {
      // The numbers change with the flower, so an old copy is never mixed with a new list.
      const answer = await fetch(`/designer/flowers/${file}?${list[name].join('-')}`);
      if (!answer.ok || !answer.body) throw new Error(`${file}: ${answer.status}`);
      return answer;
    };
    wanted = Promise.all([
      get(`${name}.mesh`).then(async answer => {
        const bytes = new Uint8Array(await answer.arrayBuffer());
        // Some servers unpack the file on the way. Packed files start with 1f 8b.
        return bytes[0] === 0x1f && bytes[1] === 0x8b ? new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : bytes;
      }),
      get(`${name}.webp`).then(answer => answer.blob()).then(blob => createImageBitmap(blob)),
    ]).then(([bytes, picture]) => ({ ...unpack(name, bytes), picture }));
    loading.set(name, wanted);
    // Try again next time if the connection dropped.
    wanted.catch(() => loading.delete(name));
  }
  return wanted;
}
