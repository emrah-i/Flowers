import { random } from '../random';

/** A repeating square of soft bumps and fine wrinkles: slope across, slope up, and height, each 0 to 255. */
export function wrinkles(size = 256): Uint8Array {
  const next = random(11);
  const height = new Float32Array(size * size);
  for (const [cells, amount, sharp] of [[5, .5, true], [9, .4, true], [17, .28, true], [34, .12, false], [70, .1, false], [128, .1, false]] as const) {
    const grid = Float32Array.from({ length: cells * cells }, next);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [gx, gy] = [x / size * cells, y / size * cells];
      const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
      const [fx, fy] = [gx - ix, gy - iy].map(f => f * f * (3 - 2 * f));
      const at = (a: number, b: number) => grid[(b % cells) * cells + a % cells];
      const value = (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
      height[y * size + x] += amount * (sharp ? 1 - Math.abs(value * 2 - 1) * 1.6 : value);
    }
  }
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => height[(y + size) % size * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    data[i] = Math.max(0, Math.min(255, 128 + (at(x - 1, y) - at(x + 1, y)) * 900));
    data[i + 1] = Math.max(0, Math.min(255, 128 + (at(x, y - 1) - at(x, y + 1)) * 900));
    data[i + 2] = Math.max(0, Math.min(255, 40 + at(x, y) * 160));
    data[i + 3] = 255;
  }
  return data;
}
