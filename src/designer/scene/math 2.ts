export type Vec = [number, number, number];
export const add = (a: Vec, b: Vec, scale = 1): Vec => [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: Vec, scale: number): Vec => [a[0] * scale, a[1] * scale, a[2] * scale];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: Vec): Vec => times(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
/** Eases from 0 to 1 between two values. */
export const ease = (from: number, to: number, value: number) => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t); };

/** Two directions square to `up` and to each other. */
export function sides(up: Vec): [Vec, Vec] {
  const x = unit(cross(up, Math.abs(up[2]) < .95 ? [0, 0, 1] : [0, -1, 0]));
  return [x, cross(x, up)];
}

/** Column by column, the way WebGL reads them. */
export type Matrix = Float32Array;
export function multiply(a: ArrayLike<number>, b: ArrayLike<number>) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
export function look(eye: Vec, target: Vec, up: Vec) {
  const z = unit(sub(eye, target));
  const x = unit(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
/** `shift` moves the picture by a part of a pixel, for smooth edges. */
export function perspective(height: number, aspect: number, near: number, far: number, shift: [number, number]) {
  const f = 1 / height;
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, shift[0], shift[1], (near + far) / (near - far), -1, 0, 0, 2 * near * far / (near - far), 0]);
}
export const flat = (size: number, near: number, far: number) =>
  new Float32Array([1 / size, 0, 0, 0, 0, 1 / size, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (near + far) / (near - far), 1]);
