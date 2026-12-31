/** Feels around finished paper, so whatever is tied to it lies against it instead of being guessed. */
import { clamp, mix } from './math';
import type { Shape } from './engine';

export type Girth = {
  /** From the middle to a ribbon pulled tight around it, at a height and in a direction. 0 is toward us. */
  around: (y: number, turn: number) => number;
  /** How far toward us it stands there, for whatever hangs in front of it. */
  front: (x: number, y: number) => number;
};
type Flat = readonly [x: number, z: number];
const circle = Math.PI * 2;
const turns = 180;

/** The shortest loop around some points. A ribbon bridges hollows the same way. */
function loop(points: Flat[]): Flat[] {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Flat[]) => {
    const out: Flat[] = [];
    for (const point of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(point);
    }
    return out.slice(0, -1);
  };
  return [...half(points), ...half([...points].reverse())];
}

export function girth(shapes: readonly Shape[], low: number, high: number): Girth {
  const step = .05;
  const count = Math.ceil((high - low) / step) + 1;
  // At every height, only the furthest point in each of many directions can touch the ribbon.
  const spots = 360;
  const outer = new Float32Array(count * spots * 3);
  for (const { position, index } of shapes) for (let t = 0; t < index.length; t += 3) for (let side = 0; side < 3; side++) {
    // Every edge that passes a height leaves one point there.
    const a = index[t + side] * 3;
    const b = index[t + (side + 1) % 3] * 3;
    const from = position[a + 1];
    const to = position[b + 1];
    const last = Math.min(count - 1, Math.floor((Math.max(from, to) - low) / step));
    for (let row = Math.max(0, Math.ceil((Math.min(from, to) - low) / step)); row <= last; row++) {
      const f = to === from ? 0 : (low + row * step - from) / (to - from);
      const x = position[a] + (position[b] - position[a]) * f;
      const z = position[a + 2] + (position[b + 2] - position[a + 2]) * f;
      // Counts around a diamond instead of a circle, which is quicker and keeps the same order.
      const lean = z / (Math.abs(x) + Math.abs(z) || 1);
      const cell = (row * spots + Math.min(spots - 1, (x < 0 ? 3 + lean : 1 - lean) / 4 * spots | 0)) * 3;
      const far = x * x + z * z;
      if (far > outer[cell]) { outer[cell] = far; outer[cell + 1] = x; outer[cell + 2] = z; }
    }
  }
  /** Works a height out the first time something asks about it. Most of the paper is never asked about. */
  const once = <T>(make: (row: number) => T) => { const done: T[] = []; return (row: number) => done[row] ??= make(row); };
  const cut = once(row => {
    const points: Flat[] = [];
    for (let cell = row * spots * 3; cell < (row + 1) * spots * 3; cell += 3) if (outer[cell]) points.push([outer[cell + 1], outer[cell + 2]]);
    return loop(points);
  });
  // The table hides the very bottom, and nothing is tied above the rim, so an empty height borrows from its neighbor.
  const loopAt = once(row => {
    for (let near = row; near >= 0; near--) if (cut(near).length > 2) return cut(near);
    for (let near = row; near < count; near++) if (cut(near).length > 2) return cut(near);
    return [];
  });
  const far = once(row => {
    const reach = new Float32Array(turns);
    const points = loopAt(row);
    for (let i = 0; i < turns; i++) {
      const s = Math.sin(i / turns * circle);
      const c = Math.cos(i / turns * circle);
      points.forEach((a, k) => {
        const b = points[(k + 1) % points.length];
        // Where a line out from the middle crosses this side of the loop.
        const p = a[0] * c - a[1] * s;
        const q = b[0] * c - b[1] * s;
        if (p > 0 === q > 0) return;
        const f = p / (p - q);
        reach[i] = Math.max(reach[i], mix(a[0], b[0], f) * s + mix(a[1], b[1], f) * c);
      });
    }
    return reach;
  });
  /** The widest part close to a height counts, so no edge of paper comes through. */
  const between = (y: number, read: (row: number) => number) => {
    const at = clamp((y - low) / step, 0, count - 1.001);
    const wide = (row: number) => Math.max(read(Math.max(0, row - 1)), read(row), read(Math.min(count - 1, row + 1)));
    return mix(wide(Math.floor(at)), wide(Math.floor(at) + 1), at % 1);
  };
  return {
    around: (y, turn) => {
      const at = ((turn / circle) % 1 + 1) % 1 * turns;
      const i = Math.floor(at) % turns;
      return between(y, row => mix(far(row)[i], far(row)[(i + 1) % turns], at % 1));
    },
    front: (x, y) => between(y, row => {
      const points = loopAt(row);
      let near = 0;
      points.forEach((a, k) => {
        const b = points[(k + 1) % points.length];
        if (a[0] > x !== b[0] > x) near = Math.max(near, mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])));
      });
      return near;
    }),
  };
}

/** The inside of finished paper: how far from the middle its nearest sheet stands, by direction (0 is toward us) and height. Open air reads as very far. */
export type Hollow = { data: Float32Array; turns: number; rows: number; /** The heights of the first and last row. */ low: number; high: number };
export function hollow(shapes: readonly Shape[], low: number): Hollow {
  const [turns, rows] = [300, 96];
  const high = shapes.reduce((most, { position }) => { for (let i = 1; i < position.length; i += 3) most = Math.max(most, position[i]); return most; }, low + 1);
  const data = new Float32Array(turns * rows).fill(1000);
  const step = (high - low) / (rows - 1);
  /** One end of a level cut goes in the first two places, the other in the last two. */
  const cut = new Float64Array(4);
  for (const { position, index } of shapes) for (let t = 0; t < index.length; t += 3) {
    const [ya, yb, yc] = [position[index[t] * 3 + 1], position[index[t + 1] * 3 + 1], position[index[t + 2] * 3 + 1]];
    const last = Math.min(rows - 1, Math.floor((Math.max(ya, yb, yc) - low) / step));
    for (let row = Math.max(0, Math.ceil((Math.min(ya, yb, yc) - low) / step)); row <= last; row++) {
      const y = low + row * step;
      // A level cut through one small triangle is a short line.
      let ends = 0;
      for (let side = 0; side < 3; side++) {
        const from = side === 0 ? ya : side === 1 ? yb : yc;
        const to = side === 0 ? yb : side === 1 ? yc : ya;
        if (from === to || y < from === y < to) continue;
        const a = index[t + side] * 3;
        const b = index[t + (side + 1) % 3] * 3;
        const f = (y - from) / (to - from);
        cut[ends++] = position[a] + (position[b] - position[a]) * f;
        cut[ends++] = position[a + 2] + (position[b + 2] - position[a + 2]) * f;
      }
      if (ends < 4) continue;
      const x = cut[0];
      const z = cut[1];
      const wide = cut[2] - x;
      const deep = cut[3] - z;
      // Close enough together to miss no direction.
      const near = Math.sqrt(Math.min(x * x + z * z, cut[2] * cut[2] + cut[3] * cut[3]));
      const count = Math.min(400, Math.ceil(Math.sqrt(wide * wide + deep * deep) / Math.max(near, .05) / circle * turns * 1.5));
      for (let i = 0; i <= count; i++) {
        const px = x + wide * i / count;
        const pz = z + deep * i / count;
        const turn = Math.atan2(px, pz) / circle * turns;
        const cell = row * turns + (turn < 0 ? turn + turns : turn) % turns | 0;
        const far = Math.sqrt(px * px + pz * pz);
        if (far < data[cell]) data[cell] = far;
      }
    }
  }
  return { data, turns, rows, low, high };
}
