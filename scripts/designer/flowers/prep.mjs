// Crops one bloom out of a scan, stands it up, lightens the mesh and repacks its texture.
import sharp from 'sharp';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
import { readGlb } from './glb.mjs';
import { scan } from './work.mjs';
await MS.ready;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = a => Math.hypot(...a),
  norm = a => {
    const l = len(a) || 1;
    return a.map(x => x / l);
  };
export const dir = (az, el) => {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
};
export async function loadModel(name) {
  const b = await scan(name);
  const g = readGlb(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  g.pixels = await Promise.all(
    g.images.map(async (im, i) =>
      g.meshes.some(m => m.image === i)
        ? (async () => {
            const r = await sharp(im.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
            return { d: r.data, w: r.info.width, h: r.info.height };
          })()
        : null,
    ),
  );
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const m of g.meshes)
    for (let i = 0; i < m.P.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3], m.P[i]);
      hi[i % 3] = Math.max(hi[i % 3], m.P[i]);
    }
  g.lo = lo;
  g.hi = hi;
  g.center = lo.map((x, i) => (x + hi[i]) / 2);
  g.R = len(sub(hi, lo)) / 2;
  return g;
}
/** All kept triangles as one soup of unique (position, normal, uv, image) corners, in bloom space: +Y faces out, radius 1. */
export function carve(g, c) {
  // c: {at:[3] in half-diagonals from center, r, up:[az,el], spin, keep(p,rgb)->bool, mesh?}
  const at = g.center.map((x, i) => x + c.at[i] * g.R),
    r = c.r * g.R,
    Y = norm(dir(...c.up));
  let X = norm(cross(Math.abs(Y[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], Y));
  let Z = cross(X, Y);
  if (c.spin) {
    const a = (c.spin * Math.PI) / 180;
    const X2 = X.map((x, i) => x * Math.cos(a) + Z[i] * Math.sin(a));
    Z = cross(X2, Y);
    X = X2;
  }
  const P = [],
    N = [],
    U = [],
    T = [],
    I = [];
  g.meshes.forEach((m, mi) => {
    if (c.mesh && !c.mesh(m, mi)) return;
    const nV = m.P.length / 3,
      map = new Int32Array(nV).fill(-1),
      ok = new Uint8Array(nV);
    const px = m.image >= 0 ? g.pixels[m.image] : null;
    const pos = new Float32Array(nV * 3);
    for (let i = 0; i < nV; i++) {
      const d = [m.P[i * 3] - at[0], m.P[i * 3 + 1] - at[1], m.P[i * 3 + 2] - at[2]];
      const p = [dot(d, X) / r, dot(d, Y) / r, dot(d, Z) / r];
      pos.set(p, i * 3);
      let rgb = [200, 200, 200];
      if (px) {
        const u = m.U[i * 2] - Math.floor(m.U[i * 2]),
          v = m.U[i * 2 + 1] - Math.floor(m.U[i * 2 + 1]);
        const o = (Math.min(px.h - 1, Math.floor(v * px.h)) * px.w + Math.min(px.w - 1, Math.floor(u * px.w))) * 3;
        rgb = [px.d[o], px.d[o + 1], px.d[o + 2]];
      } else if (m.C) rgb = [0, 1, 2].map(k => 255 * Math.pow(m.C.d[i * m.C.n + k], 1 / 2.2));
      ok[i] = c.keep ? (c.keep(p, rgb) ? 1 : 0) : len(p) < 1 ? 1 : 0;
    }
    if (!m.N) {
      m.N = new Float32Array(nV * 3);
      for (let t = 0; t < m.I.length; t += 3) {
        const [a, b, d] = [m.I[t] * 3, m.I[t + 1] * 3, m.I[t + 2] * 3];
        const e = sub([m.P[b], m.P[b + 1], m.P[b + 2]], [m.P[a], m.P[a + 1], m.P[a + 2]]),
          f = sub([m.P[d], m.P[d + 1], m.P[d + 2]], [m.P[a], m.P[a + 1], m.P[a + 2]]),
          n = cross(e, f);
        for (const k of [a, b, d]) for (let j = 0; j < 3; j++) m.N[k + j] += n[j];
      }
    }
    for (let t = 0; t < m.I.length; t += 3) {
      const tri = [m.I[t], m.I[t + 1], m.I[t + 2]];
      if (!tri.every(i => ok[i])) continue;
      for (const i of tri) {
        if (map[i] < 0) {
          map[i] = P.length / 3;
          P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
          const n = norm([m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]);
          N.push(dot(n, X), dot(n, Y), dot(n, Z));
          U.push(m.U[i * 2], m.U[i * 2 + 1]);
          T.push(m.image, ...(m.C ? [0, 1, 2].map(k => Math.pow(m.C.d[i * m.C.n + k], 1 / 2.2)) : [1, 1, 1]));
        }
        I.push(map[i]);
      }
    }
  });
  return { P: new Float32Array(P), N: new Float32Array(N), U: new Float32Array(U), T: new Float32Array(T), I: new Uint32Array(I) };
}
const compact = (m, I) => {
  const map = new Int32Array(m.P.length / 3).fill(-1);
  let n = 0;
  const o = { P: [], N: [], U: [], T: [] };
  const J = new Uint32Array(I.length);
  I.forEach((v, k) => {
    if (map[v] < 0) {
      map[v] = n++;
      for (let j = 0; j < 3; j++) {
        o.P.push(m.P[v * 3 + j]);
        o.N.push(m.N[v * 3 + j]);
      }
      o.U.push(m.U[v * 2], m.U[v * 2 + 1]);
      for (let j = 0; j < 4; j++) o.T.push(m.T[v * 4 + j]);
    }
    J[k] = map[v];
  });
  return { P: new Float32Array(o.P), N: new Float32Array(o.N), U: new Float32Array(o.U), T: new Float32Array(o.T), I: J };
};
/** Drops loose crumbs smaller than a share of the whole. */
export function largest(m, min = 0.02) {
  const n = m.P.length / 3,
    par = Int32Array.from({ length: n }, (_, i) => i);
  const find = i => {
    while (par[i] !== i) i = par[i] = par[par[i]];
    return i;
  };
  const key = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${m.P[i * 3].toFixed(4)},${m.P[i * 3 + 1].toFixed(4)},${m.P[i * 3 + 2].toFixed(4)}`;
    const o = key.get(k);
    if (o === undefined) key.set(k, i);
    else par[find(i)] = find(o);
  }
  for (let t = 0; t < m.I.length; t += 3) {
    const a = find(m.I[t]);
    par[find(m.I[t + 1])] = a;
    par[find(m.I[t + 2])] = a;
  }
  const c = new Map();
  for (let t = 0; t < m.I.length; t += 3) {
    const k = find(m.I[t]);
    c.set(k, (c.get(k) ?? 0) + 1);
  }
  const keep = (m.I.length / 3) * min;
  const I = [];
  for (let t = 0; t < m.I.length; t += 3) if (c.get(find(m.I[t])) >= keep) I.push(m.I[t], m.I[t + 1], m.I[t + 2]);
  return compact(m, new Uint32Array(I));
}
export function simplify(m, tris, err = 0.05) {
  if (m.I.length / 3 <= tris) return m;
  const n = m.P.length / 3;
  const A = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) {
    A.set([m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2], m.U[i * 2], m.U[i * 2 + 1]], i * 5);
  }
  let [I, e] = MS.simplifyWithAttributes(m.I, m.P, 3, A, 5, [0.15, 0.15, 0.15, 0.5, 0.5], null, tris * 3, err, ['Prune']);
  if (I.length / 3 > tris * 1.15) [I, e] = MS.simplifyWithAttributes(m.I, m.P, 3, A, 5, [0.1, 0.1, 0.1, 0.3, 0.3], null, tris * 3, 1, ['Prune', 'Permissive']);
  return Object.assign(compact(m, I), { err: e });
}
export function weld(m) {
  const n = m.P.length / 3,
    key = new Map(),
    map = new Uint32Array(n);
  const o = { P: [], N: [], U: [], T: [] };
  let c = 0;
  for (let i = 0; i < n; i++) {
    const k = `${m.P[i * 3].toFixed(5)},${m.P[i * 3 + 1].toFixed(5)},${m.P[i * 3 + 2].toFixed(5)},${m.U[i * 2].toFixed(5)},${m.U[i * 2 + 1].toFixed(5)},${m.T[i * 4]}`;
    let j = key.get(k);
    if (j === undefined) {
      j = c++;
      key.set(k, j);
      for (let q = 0; q < 3; q++) {
        o.P.push(m.P[i * 3 + q]);
        o.N.push(m.N[i * 3 + q]);
      }
      o.U.push(m.U[i * 2], m.U[i * 2 + 1]);
      for (let q = 0; q < 4; q++) o.T.push(m.T[i * 4 + q]);
    }
    map[i] = j;
  }
  return { P: new Float32Array(o.P), N: new Float32Array(o.N), U: new Float32Array(o.U), T: new Float32Array(o.T), I: m.I.map(i => map[i]) };
}
/** Repacks the used parts of the texture into one square. Returns raw RGB plus coverage. */
export function repack(g, m, size, pad = 3) {
  const n = m.P.length / 3,
    par = Int32Array.from({ length: n }, (_, i) => i);
  const find = i => {
    while (par[i] !== i) i = par[i] = par[par[i]];
    return i;
  };
  for (let t = 0; t < m.I.length; t += 3) {
    const a = find(m.I[t]);
    par[find(m.I[t + 1])] = a;
    par[find(m.I[t + 2])] = a;
  }
  const ch = new Map();
  for (let i = 0; i < n; i++) {
    const k = find(i);
    let c = ch.get(k);
    if (!c) ch.set(k, (c = { im: m.T[i * 4], x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, v: [] }));
    const px = g.pixels[c.im];
    const x = m.U[i * 2] * px.w,
      y = m.U[i * 2 + 1] * px.h;
    c.x0 = Math.min(c.x0, x);
    c.y0 = Math.min(c.y0, y);
    c.x1 = Math.max(c.x1, x);
    c.y1 = Math.max(c.y1, y);
    c.v.push(i);
  }
  const list = [...ch.values()].sort((a, b) => b.y1 - b.y0 - (a.y1 - a.y0));
  const tryPack = s => {
    let x = 0,
      y = 0,
      row = 0;
    for (const c of list) {
      const w = Math.ceil((c.x1 - c.x0) * s) + pad * 2,
        h = Math.ceil((c.y1 - c.y0) * s) + pad * 2;
      if (w > size) return false;
      if (x + w > size) {
        x = 0;
        y += row;
        row = 0;
      }
      c.ox = x + pad;
      c.oy = y + pad;
      c.w = w;
      c.h = h;
      row = Math.max(row, h);
      x += w;
      if (y + row > size) return false;
    }
    return true;
  };
  let lo = 0.02,
    hi = 8;
  for (let i = 0; i < 24; i++) {
    const s = (lo + hi) / 2;
    if (tryPack(s)) lo = s;
    else hi = s;
  }
  const s = Math.min(lo, 1.5);
  tryPack(s);
  const out = new Float32Array(size * size * 3),
    cov = new Uint8Array(size * size);
  const U = new Float32Array(n * 2);
  for (const c of list) {
    const px = g.pixels[c.im];
    const k = Math.max(1, Math.round(1 / s));
    for (let y = -pad; y < c.h - pad; y++)
      for (let x = -pad; x < c.w - pad; x++) {
        const X = c.ox + x,
          Y = c.oy + y;
        if (X < 0 || Y < 0 || X >= size || Y >= size) continue;
        let r = [0, 0, 0];
        for (let a = 0; a < k; a++)
          for (let b = 0; b < k; b++) {
            const sx = c.x0 + (x + (b + 0.5) / k) / s - 0.5,
              sy = c.y0 + (y + (a + 0.5) / k) / s - 0.5;
            const ix = Math.floor(sx),
              iy = Math.floor(sy),
              fx = sx - ix,
              fy = sy - iy;
            for (const [dx, dy, w] of [
              [0, 0, (1 - fx) * (1 - fy)],
              [1, 0, fx * (1 - fy)],
              [0, 1, (1 - fx) * fy],
              [1, 1, fx * fy],
            ]) {
              const o = (((((iy + dy) % px.h) + px.h) % px.h) * px.w + ((((ix + dx) % px.w) + px.w) % px.w)) * 3;
              for (let j = 0; j < 3; j++) r[j] += px.d[o + j] * w;
            }
          }
        const o = Y * size + X;
        for (let j = 0; j < 3; j++) out[o * 3 + j] = r[j] / k / k;
        cov[o] = 1;
      }
    for (const i of c.v) {
      const px2 = g.pixels[c.im];
      U[i * 2] = (c.ox + (m.U[i * 2] * px2.w - c.x0) * s) / size;
      U[i * 2 + 1] = (c.oy + (m.U[i * 2 + 1] * px2.h - c.y0) * s) / size;
    }
  }
  return { rgb: out, cov, U, size, scale: s, charts: list.length };
}
/** Makes the gray-plus-mask picture. `gray` weighs red, green and blue; `petal` says how much a color belongs to a petal. */
export function where(r, m) {
  const s = r.size,
    W = new Float32Array(s * s * 3);
  for (let t = 0; t < m.I.length; t += 3) {
    const v = [m.I[t], m.I[t + 1], m.I[t + 2]];
    const x = v.map(i => r.U[i * 2] * s),
      y = v.map(i => r.U[i * 2 + 1] * s);
    const d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
    if (!d) continue;
    for (let Y = Math.max(0, Math.floor(Math.min(...y)) - 2); Y <= Math.min(s - 1, Math.max(...y) + 2); Y++)
      for (let X = Math.max(0, Math.floor(Math.min(...x)) - 2); X <= Math.min(s - 1, Math.max(...x) + 2); X++) {
        const b = ((X + 0.5 - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (Y + 0.5 - y[0])) / d,
          c = ((x[1] - x[0]) * (Y + 0.5 - y[0]) - (X + 0.5 - x[0]) * (y[1] - y[0])) / d,
          a = 1 - b - c;
        const o = (Y * s + X) * 3;
        const inside = a >= 0 && b >= 0 && c >= 0;
        if (!inside && (W[o] || a < -0.3 || b < -0.3 || c < -0.3)) continue;
        for (let k = 0; k < 3; k++) W[o + k] = a * m.P[v[0] * 3 + k] + b * m.P[v[1] * 3 + k] + c * m.P[v[2] * 3 + k];
      }
  }
  return W;
}
export function tone(r, { gray = [0.3, 0.6, 0.1], petal = () => 1, mid = 0.66, soft = 1, W, stain, clean = 0 } = {}) {
  const at = i => (W ? [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]] : [0, 0, 0]);
  const n = r.size * r.size,
    out = Buffer.alloc(n * 4),
    v = new Float32Array(n),
    list = [];
  for (let i = 0; i < n; i++) {
    if (!r.cov[i]) continue;
    v[i] = (r.rgb[i * 3] * gray[0] + r.rgb[i * 3 + 1] * gray[1] + r.rgb[i * 3 + 2] * gray[2]) / 255;
    if (petal([r.rgb[i * 3], r.rgb[i * 3 + 1], r.rgb[i * 3 + 2]], at(i)) > 0.5) list.push(v[i]);
  }
  if (!list.length) list.push(0, 0.5, 1);
  list.sort((a, b) => a - b);
  const q = p => list[Math.floor((list.length - 1) * p)];
  const lo = q(0.01) * 0.6,
    hi = q(0.995),
    m = (q(0.5) - lo) / (hi - lo);
  const g = (Math.log(mid) / Math.log(m)) * soft;
  for (let i = 0; i < n; i++) {
    const k = r.cov[i] ? petal([r.rgb[i * 3], r.rgb[i * 3 + 1], r.rgb[i * 3 + 2]], at(i)) : 1;
    const t = r.cov[i] ? Math.pow(Math.min(1, Math.max(0, (v[i] - lo) / (hi - lo))), g) : mid;
    const c = 255 * t;
    for (let j = 0; j < 3; j++) out[i * 4 + j] = k > 0.5 ? c : r.rgb[i * 3 + j];
    if (k <= 0.5) out[i * 4 + 1] = r.rgb[i * 3 + 1];
    if (k <= 0.5 && stain) {
      const q = stain([r.rgb[i * 3], r.rgb[i * 3 + 1], r.rgb[i * 3 + 2]], at(i));
      for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.max(0, Math.min(255, q[j]));
    }
    out[i * 4 + 3] = k > 0.5 ? 255 : 0;
  }
  if (clean) wipe(out, r, clean);
  console.log('tone lo', lo.toFixed(2), 'hi', hi.toFixed(2), 'gamma', g.toFixed(2));
  return out;
}
/** For scans whose picture is in splinters: takes a new picture from straight above and one from below, and splits the light mesh between them. */
export function rephotograph(g, high, low, size) {
  const rgb = new Float32Array(size * size * 3),
    cov = new Uint8Array(size * size),
    depth = new Float32Array(size * size).fill(-1e9);
  let R = 0;
  for (let i = 0; i < high.P.length; i += 3) R = Math.max(R, Math.abs(high.P[i]), Math.abs(high.P[i + 2]));
  R *= 1.01;
  // The view from above gets the bigger circle.
  const views = [
    { s: 0.66, ox: 0.33, oy: 0.33, k: 1 },
    { s: 0.33, ox: 0.83, oy: 0.83, k: -1 },
  ];
  const uv = (v, x, z) => [v.ox + ((x / R) * v.s) / 2, v.oy + ((z / R) * v.s) / 2];
  for (const v of views)
    for (let t = 0; t < high.I.length; t += 3) {
      const a = [high.I[t], high.I[t + 1], high.I[t + 2]];
      const q = a.map(i => uv(v, high.P[i * 3], high.P[i * 3 + 2]).map(c => c * size)),
        h = a.map(i => high.P[i * 3 + 1] * v.k);
      const [x, y] = [q.map(p => p[0]), q.map(p => p[1])];
      const d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
      if (Math.abs(d) < 1e-9) continue;
      const px = g.pixels[high.T[a[0] * 4]];
      for (let Y = Math.floor(Math.min(...y)); Y <= Math.max(...y); Y++)
        for (let X = Math.floor(Math.min(...x)); X <= Math.max(...x); X++) {
          const b = ((X + 0.5 - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (Y + 0.5 - y[0])) / d,
            c = ((x[1] - x[0]) * (Y + 0.5 - y[0]) - (X + 0.5 - x[0]) * (y[1] - y[0])) / d,
            w = [1 - b - c, b, c];
          if (w.some(e => e < -0.02) || X < 0 || Y < 0 || X >= size || Y >= size) continue;
          const o = Y * size + X,
            z = w[0] * h[0] + w[1] * h[1] + w[2] * h[2];
          if (z <= depth[o]) continue;
          depth[o] = z;
          cov[o] = 1;
          let U = 0,
            V = 0;
          for (let k = 0; k < 3; k++) {
            U += w[k] * high.U[a[k] * 2];
            V += w[k] * high.U[a[k] * 2 + 1];
          }
          const sx = Math.min(px.w - 1, Math.max(0, Math.floor((U - Math.floor(U)) * px.w))),
            sy = Math.min(px.h - 1, Math.max(0, Math.floor((V - Math.floor(V)) * px.h)));
          for (let k = 0; k < 3; k++) rgb[o * 3 + k] = px.d[(sy * px.w + sx) * 3 + k];
        }
    }
  for (let pass = 0; pass < 10; pass++) {
    const was = cov.slice();
    for (let y = 1; y < size - 1; y++)
      for (let x = 1; x < size - 1; x++) {
        const o = y * size + x;
        if (was[o]) continue;
        let n = 0,
          s = [0, 0, 0];
        for (const e of [-1, 1, -size, size])
          if (was[o + e]) {
            n++;
            for (let k = 0; k < 3; k++) s[k] += rgb[(o + e) * 3 + k];
          }
        if (n) {
          cov[o] = 1;
          for (let k = 0; k < 3; k++) rgb[o * 3 + k] = s[k] / n;
        }
      }
  }
  // Every corner belongs to one of the two pictures.
  const map = new Map(),
    P = [],
    N = [],
    U = [],
    I = [];
  for (let t = 0; t < low.I.length; t += 3) {
    const a = [low.I[t], low.I[t + 1], low.I[t + 2]];
    const p = a.map(i => [low.P[i * 3], low.P[i * 3 + 1], low.P[i * 3 + 2]]);
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    const v = n[1] >= -0.15 * len(n) ? 0 : 1;
    for (const i of a) {
      const k = i * 2 + v;
      if (!map.has(k)) {
        map.set(k, P.length / 3);
        for (let j = 0; j < 3; j++) {
          P.push(low.P[i * 3 + j]);
          N.push(low.N[i * 3 + j]);
        }
        U.push(...uv(views[v], low.P[i * 3], low.P[i * 3 + 2]));
      }
      I.push(map.get(k));
    }
  }
  return { mesh: { P: new Float32Array(P), N: new Float32Array(N), I: new Uint32Array(I) }, rgb, cov, U: new Float32Array(U), size, scale: 1, charts: 2 };
}

/** Lifts small dark flecks and brown rims to the tone around them, and leaves wide shadows alone. */
function wipe(out, r, by) {
  const s = r.size,
    n = s * s;
  const g = new Float32Array(n);
  for (let i = 0; i < n; i++) g[i] = out[i * 4 + 3] && r.cov[i] ? out[i * 4] : -1;
  const slide = (a, pick) => {
    let from = a;
    for (const step of [1, s]) {
      const to = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let best = from[i];
        const at = step === 1 ? i % s : Math.floor(i / s);
        for (let k = -by; k <= by; k++) {
          const q = at + k;
          if (q < 0 || q >= s) continue;
          const v = from[i + k * step];
          if (v >= 0 && (best < 0 || pick(v, best))) best = v;
        }
        to[i] = best;
      }
      from = to;
    }
    return from;
  };
  const wide = slide(g, (a, b) => a > b),
    back = slide(wide, (a, b) => a < b);
  for (let i = 0; i < n; i++)
    if (g[i] >= 0) {
      const lift = Math.max(0, back[i] - g[i]);
      const v = g[i] + Math.max(0, lift - 14) * 0.92;
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = Math.min(255, v);
    }
}
