/** Builds the simple shapes everything but the flowers is made of. Sizes are in inches. */
import { add, cross, sides, sub, times, unit, type Vec } from './math';
import type { Shape } from './engine';

type Point = { at: Vec; uv?: [number, number] };

/** A sheet bent into any shape: `point` gives the place of each step across (0 to 1) and along (0 to 1). */
export function sheet(across: number, along: number, point: (u: number, v: number) => Point): Shape {
  const count = (across + 1) * (along + 1);
  const [position, uv] = [new Float32Array(count * 3), new Float32Array(count * 2)];
  for (let j = 0, i = 0; j <= along; j++) for (let k = 0; k <= across; k++, i++) {
    const { at, uv: place } = point(k / across, j / along);
    position.set(at, i * 3);
    uv.set(place ?? [k / across, j / along], i * 2);
  }
  const index = new Uint16Array(across * along * 6);
  for (let j = 0, i = 0; j < along; j++) for (let k = 0; k < across; k++) {
    const a = j * (across + 1) + k;
    index.set([a, a + 1, a + across + 2, a, a + across + 2, a + across + 1], i);
    i += 6;
  }
  return withNormals(position, uv, index);
}

/** Works out which way every corner faces from the triangles around it. */
export function withNormals(position: Float32Array, uv: Float32Array, index: Uint16Array | Uint32Array): Shape {
  const normal = new Float32Array(position.length);
  const corner = (i: number): Vec => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [corner(index[t]), corner(index[t + 1]), corner(index[t + 2])];
    const face = cross(sub(b, a), sub(c, a));
    for (let k = 0; k < 3; k++) for (let axis = 0; axis < 3; axis++) normal[index[t + k] * 3 + axis] += face[axis];
  }
  for (let i = 0; i < normal.length; i += 3) normal.set(unit([normal[i], normal[i + 1], normal[i + 2]]), i);
  return { position, normal, uv, index };
}

/** Several shapes in one, so they draw together. */
export function join(shapes: readonly Shape[]): Shape {
  const size = (pick: (shape: Shape) => ArrayLike<number>) => shapes.reduce((sum, shape) => sum + pick(shape).length, 0);
  const [position, normal, uv] = [new Float32Array(size(s => s.position)), new Float32Array(size(s => s.normal)), new Float32Array(size(s => s.uv))];
  const index = new Uint32Array(size(s => s.index));
  let [corners, faces] = [0, 0];
  for (const shape of shapes) {
    position.set(shape.position, corners * 3); normal.set(shape.normal, corners * 3); uv.set(shape.uv, corners * 2);
    for (let i = 0; i < shape.index.length; i++) index[faces + i] = shape.index[i] + corners;
    corners += shape.position.length / 3; faces += shape.index.length;
  }
  return { position, normal, uv, index };
}

/** A round rod along a path, such as a stem or a cord. */
export function rod(path: (t: number) => Vec, radius: number | ((t: number) => number), steps = 12, round = 7): Shape {
  const wide = typeof radius === 'number' ? () => radius : radius;
  return sheet(round, steps + 1, (u, row) => {
    // The last row closes the end.
    const [v, open] = [Math.min(1, row * (steps + 1) / steps), row < 1 ? 1 : 0];
    const at = path(v);
    const ahead = unit(sub(path(Math.min(1, v + .01)), path(Math.max(0, v - .01))));
    const [x, y] = sides(ahead);
    const angle = -u * Math.PI * 2;
    return { at: add(add(at, x, Math.cos(angle) * wide(v) * open), y, Math.sin(angle) * wide(v) * open), uv: [u, v] };
  });
}

/** A ball, or part of one: `from` and `to` run from the top (0) to the bottom (1). */
export function ball(center: Vec, radius: Vec, round = 16, tall = 10, from = 0, to = 1): Shape {
  return sheet(round, tall, (u, v) => {
    const [a, b] = [-u * Math.PI * 2, (from + (to - from) * v) * Math.PI];
    return { at: [center[0] + Math.sin(b) * Math.cos(a) * radius[0], center[1] + Math.cos(b) * radius[1], center[2] + Math.sin(b) * Math.sin(a) * radius[2]], uv: [u, v] };
  });
}

/** A smooth curve through points, with even speed between them. */
export function curve(points: readonly Vec[]) {
  return (t: number): Vec => {
    const scaled = Math.min(.99999, Math.max(0, t)) * (points.length - 1);
    const i = Math.floor(scaled);
    const f = scaled - i;
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)) as Vec;
  };
}

/** Twelve numbers that place one copy: where it is, which way its top points, how far it is turned, and its size. */
export function place(at: Vec, up: Vec, turn = 0, size: number | Vec = 1, tone: readonly [number, number, number, number] = [1, 1, 1, 1]) {
  const [x, z] = sides(up);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [wide, tall, deep] = typeof size === 'number' ? [size, size, size] : size;
  const X = times(add(times(x, c), z, s), wide);
  const Y = times(up, tall);
  const Z = times(add(times(x, -s), z, c), deep);
  return [X[0], Y[0], Z[0], at[0], X[1], Y[1], Z[1], at[1], X[2], Y[2], Z[2], at[2], ...tone];
}
/** One copy, left where it was built. */
export const still = (tone: readonly [number, number, number, number] = [1, 1, 1, 1]) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...tone]);
