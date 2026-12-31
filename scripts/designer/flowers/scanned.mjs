// Turns each scan into one bloom: where it is, which way it faces, what to leave out, and how to tell petals from the rest.
import { save } from './work.mjs';
import { loadModel, carve, largest, where, simplify, weld, repack, tone, rephotograph } from './prep.mjs';
const green = ([r, g, b]) => g > r * 0.98 && g > b * 1.12;
const L = p => Math.hypot(...p);
export const config = {
  rose: { at: [0, 0.1, 0], r: 0.62, up: [0, 90], keep: p => p[1] > -0.62, gray: [0.85, 0.15, 0], clean: 9, petal: ([r, g, b], p) => (p[1] < -0.12 && g > r * 0.95 && g > b * 1.1 ? 0 : 1) },
  bud: { at: [0.16, 0.3, 0.07], r: 0.45, up: [0, 90], keep: p => p[1] > -1 && L([p[0], 0, p[2]]) < 1.1 && p[1] < 1.2, gray: [0.9, 0.1, 0], clean: 8, petal: () => 1 },
  garden: { at: [0, 0.14, 0.21], r: 0.5, up: [0, 10], keep: p => L(p) < 1.12 && p[1] > -0.55, gray: [0.9, 0.1, 0], clean: 6, petal: c => (green(c) ? 0 : 1) },
  peony: {
    at: [0, 0.35, 0],
    r: 0.53,
    up: [0, 85],
    keep: (p, c) => L([p[0], 0, p[2]]) < 1.15 && p[1] > -0.45 && !green(c),
    gray: [0.9, 0, 0.1],
    clean: 6,
    petal: () => 1,
  },
  peonyb: { at: [0.04, 0.6, -0.03], r: 0.27, up: [0, 80], keep: p => L(p) < 1.25 && p[1] > -0.7, gray: [0.7, 0.3, 0], petal: c => (green(c) ? 0 : 1) },
  tulip: {
    shape: ([x, y, z]) => {
      const t = Math.max(0, (y + 0.55) / 1.45),
        k = 1 - 0.44 * t * t;
      return [x * k * 0.94, y * 1.06, z * k * 0.94];
    },
    at: [0, 0.17, 0],
    r: 0.55,
    up: [0, 90],
    keep: p => p[1] > -1.3,
    gray: [0.95, 0.05, 0],
    petal: ([r, g, b]) => (r > g * 1.45 ? 1 : 0),
  },
  hydrangea: {
    at: [-0.15, 0.34, 0.05],
    r: 0.38,
    up: [0, 60],
    keep: (p, c) => L(p) < 1.15 && !(c[1] > c[2] * 1.25 && c[1] > c[0] * 1.05),
    gray: [0, 0.3, 0.7],
    petal: () => 1,
  },
  lily: { at: [0.1, 0.14, 0], r: 0.5, up: [70, 25], keep: p => L(p) < 1.2, gray: [0.3, 0.6, 0.1], petal: ([r, g, b]) => (g > r * 1.06 || r > b * 1.35 ? 0 : 1) },
  orchid: { at: [0.08, 0.36, 0.07], r: 0.34, up: [0, 10], keep: p => L(p) < 1.1, gray: [0.4, 0, 0.6], petal: ([r, g, b]) => (b < r * 0.6 ? 0 : 1) },
  sunflower: {
    above: true,
    at: [-0.01, -0.02, 0.33],
    r: 0.58,
    up: [0, 5],
    keep: p => L(p) < 1.3 && p[1] > -0.7,
    gray: [0.25, 0.75, 0],
    mid: 0.55,
    soft: 0.8,
    petal: ([r, g, b], p) => (Math.hypot(p[0], p[2]) < 0.46 || g > r * 1.0 || r < 110 ? 0 : 1),
    stain: (c, p) => {
      const R = Math.hypot(p[0], p[2]);
      if (R > 0.47 || p[1] < -0.4) return c;
      const l = (c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1) / 255,
        k = 0.7 + 0.6 * R;
      return [(30 + 150 * l) * k, (18 + 90 * l) * k, (8 + 36 * l) * k];
    },
  },
};
export async function make(name, o = {}) {
  const c = { ...config[name], ...o };
  const g = await loadModel(name);
  let m = weld(largest(carve(g, c), c.crumbs ?? 0.02));
  if (c.shape)
    for (let i = 0; i < m.P.length; i += 3) {
      const q = c.shape([m.P[i], m.P[i + 1], m.P[i + 2]]);
      m.P.set(q, i);
    }
  if (!m.I.length) throw new Error('empty ' + name);
  let lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (let i = 0; i < m.P.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], m.P[i]);
    hi[i % 3] = Math.max(hi[i % 3], m.P[i]);
  }
  let t = simplify(m, c.tris ?? 6000);
  const size = c.size ?? 1024;
  const r = c.above ? rephotograph(g, m, t, size) : repack(g, t, size);
  if (c.above) t = r.mesh;
  const px = tone(r, { ...c, W: where(r, t) });
  console.log(
    name,
    (m.I.length / 3) | 0,
    '->',
    t.I.length / 3,
    'err',
    t.err?.toFixed(3),
    'scale',
    r.scale.toFixed(2),
    'charts',
    r.charts,
    'box',
    lo.map(x => x.toFixed(2)).join(),
    hi.map(x => x.toFixed(2)).join(),
  );
  save(name, px, { P: t.P, N: t.N, U: r.U, I: t.I });
}
