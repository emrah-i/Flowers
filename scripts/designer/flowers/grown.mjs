// Flowers, leaves and fillers built petal by petal, for the ones no free scan exists for.

const { PI, sin, cos, min, max, abs, sqrt, hypot, floor } = Math;
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const rng = seed => {
  let s = ((seed + 1) * 0x6d2b79f5) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let m = Math.imul(s ^ (s >>> 15), 1 | s);
    m = (m + Math.imul(m ^ (m >>> 7), 61 | m)) ^ m;
    return ((m ^ (m >>> 14)) >>> 0) / 4294967296;
  };
};
const golden = 2.399963;
const bez = (a, b, c, t) => a.map((x, i) => (1 - t) * (1 - t) * x + 2 * (1 - t) * t * b[i] + t * t * c[i]);
class Plant {
  constructor() {
    this.P = [];
    this.U = [];
    this.I = [];
  }
  /** region: [u0,v0,u1,v1] in the picture */
  patch(nu, nv, fn, region, move = p => p) {
    const base = this.P.length / 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv;
        const p = move(fn(u * 2 - 1, v));
        this.P.push(...p);
        this.U.push(mix(region[0], region[2], u), mix(region[1], region[3], v));
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        this.I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
      }
    return this;
  }
  rod(path, r, region, steps = 6, round = 5) {
    const f = t => path(clamp(t));
    return this.patch(
      round,
      steps,
      (u, v) => {
        const a = (u + 1) * PI,
          p = f(v),
          q = f(v + 0.02),
          o = f(v - 0.02);
        const d = norm(sub(q, o));
        const x = norm(cross(d, abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
          y = cross(d, x);
        const R = typeof r === 'number' ? r : r(v);
        return p.map((c, k) => c + (x[k] * cos(a) + y[k] * sin(a)) * R);
      },
      region,
    );
  }
  dome(c, r, region, round = 8, tall = 4, to = 0.55) {
    return this.patch(
      round,
      tall,
      (u, v) => {
        const a = (u + 1) * PI,
          b = v * PI * to;
        return [c[0] + sin(b) * cos(a) * r[0], c[1] + cos(b) * r[1], c[2] + sin(b) * sin(a) * r[2]];
      },
      region,
    );
  }
  finish() {
    const n = this.P.length / 3,
      N = new Float32Array(n * 3);
    const at = i => [this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]];
    for (let t = 0; t < this.I.length; t += 3) {
      const [a, b, c] = [this.I[t], this.I[t + 1], this.I[t + 2]];
      const f = cross(sub(at(b), at(a)), sub(at(c), at(a)));
      for (const k of [a, b, c]) for (let j = 0; j < 3; j++) N[k * 3 + j] += f[j];
    }
    for (let i = 0; i < n; i++) {
      const l = hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
      N[i * 3] /= l;
      N[i * 3 + 1] /= l;
      N[i * 3 + 2] /= l;
    }
    return { P: this.P, N: [...N], U: this.U, I: this.I };
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm = a => {
    const l = hypot(...a) || 1;
    return a.map(x => x / l);
  };
const spin = (p, a) => [p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)];
/** A petal in the plane facing +Z outward: path [out, up] along v, half width by v, cupping and ruffles. */
const petal =
  ({ path, wide, cup = 0, ruffle = 0, waves = 3, phase = 0, round = 0.2, twist = 0 }) =>
  (u, v) => {
    const t = v * (1 - round * u * u * ease(0.3, 1, v));
    const [o, h] = path(t);
    const [o2, h2] = path(min(1, t + 0.02));
    const [o1, h1] = path(max(0, t - 0.02));
    const l = hypot(o2 - o1, h2 - h1) || 1;
    const nx = (h2 - h1) / l,
      ny = -(o2 - o1) / l;
    /* normal in the out/up plane */ const w = wide(t) * u;
    const lift = -cup * u * u * wide(t) + ruffle * sin(u * waves * PI + phase) * ease(0.35, 1, v) + twist * u * v;
    return [w, h - ny * lift, o - nx * lift];
  };
/** Wraps a petal around a vertical axis, so wide petals follow the cup they are part of. */
const hug =
  (fn, amount = 1) =>
  (u, v) => {
    const [x, y, z] = fn(u, v);
    const r = max(0.04, abs(z));
    const a = (x / r) * amount;
    const s = z < 0 ? -1 : 1;
    return [mix(x, sin(a) * r, amount), y, mix(z, cos(a) * r * s, amount)];
  };

/** A petal that follows a cup: `r(t)` and `h(t)` are the cup's outline from base to rim, `half` how far the petal reaches around it. */
const cup =
  ({ r, h, half, round = 0.4, ruffle = 0, waves = 2, phase = 0, lift = 0, tip = 0 }) =>
  (u, v) => {
    const e = (1 - round * (1 - sqrt(max(0, 1 - u * u * 0.985))) + tip * (1 - abs(u)) ** 2) * v;
    const w = 0.34 + 0.66 * ease(-0.1, 0.62, v);
    const a = u * half * w;
    const wave = ruffle * sin(u * waves * PI + phase) * ease(0.4, 1, v);
    const R = r(e) + wave + 0.035 * u * (v > 0.1 ? 1 : 0) * lift;
    return [sin(a) * R, h(e) + wave * 0.55, cos(a) * R];
  };
// Pictures: gray petals (alpha 255) and natural colors (alpha 0).
class Paint {
  constructor(size = 512) {
    this.s = size;
    this.d = Buffer.alloc(size * size * 4);
  }
  area([u0, v0, u1, v1], fn) {
    const s = this.s;
    for (let y = floor(v0 * s); y < min(s, Math.ceil(v1 * s)); y++)
      for (let x = floor(max(0, u0 - 0.01) * s); x < min(s, Math.ceil((u1 + 0.01) * s)); x++) {
        const c = fn(clamp(((x + 0.5) / s - u0) / (u1 - u0)) * 2 - 1, clamp(((y + 0.5) / s - v0) / (v1 - v0)));
        const o = (y * s + x) * 4;
        if (typeof c === 'number') {
          const g = 255 * clamp(c);
          this.d[o] = this.d[o + 1] = this.d[o + 2] = g;
          this.d[o + 3] = 255;
        } else {
          for (let k = 0; k < 3; k++) this.d[o + k] = clamp(c[k], 0, 255);
          this.d[o + 3] = 255 * (c[3] ?? 0);
        }
      }
    return this;
  }
}
const noise2 = seed => {
  const r = rng(seed),
    g = Array.from({ length: 4096 }, r);
  return (x, y) => {
    const ix = floor(x),
      iy = floor(y),
      f = x - ix,
      h = y - iy,
      a = f * f * (3 - 2 * f),
      b = h * h * (3 - 2 * h);
    const q = (i, j) => g[(j & 63) * 64 + (i & 63)];
    return mix(mix(q(ix, iy), q(ix + 1, iy), a), mix(q(ix, iy + 1), q(ix + 1, iy + 1), a), b);
  };
};
const veins = (seed, { base = 0.42, mid = 0.68, edge = 0.84, line = 0.07, fan = 1.6 } = {}) => {
  const n = noise2(seed);
  return (u, v) => {
    const spreadU = u * (1 + fan * (1 - v));
    const l = n(spreadU * 26 + 8, v * 3) * 0.6 + n(spreadU * 52 + 40, v * 5 + 9) * 0.4;
    const m = n(u * 4 + 20, v * 4 + 3);
    const rim = ease(0.75, 1, max(abs(u), v));
    return mix(base, mid, ease(0, 0.45, v)) + (edge - mid) * rim + (l - 0.5) * line * 2 * (1 - rim * 0.5) + (m - 0.5) * 0.1;
  };
};
const leafy = (seed, dark, light, rib = 0.5, back) => {
  const n = noise2(seed);
  return (u, v) => {
    const mid = 1 - ease(0, 0.06, abs(u));
    const side = 0.5 + 0.5 * sin((v * 14 - abs(u) * 5) * PI);
    const t = clamp(0.42 + (n(u * 5 + 9, v * 8) - 0.5) * 0.5 + side * 0.13 + mid * rib + (n(u * 40 + 9, v * 60) - 0.5) * 0.16);
    return dark.map((c, k) => mix(c, light[k], t));
  };
};
const A = [0, 0, 0.72, 1],
  B = [0.74, 0, 0.98, 0.48],
  C = [0.74, 0.52, 0.98, 1];

const make = {
  // About ninety thin petals, wrapped into a globe. The inner ones close over a green button, the outer ones let go a little.
  ranunculus() {
    const p = new Plant(),
      r = rng(5);
    const N = 17;
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1),
        count = k < 2 ? 3 : k < 6 ? 4 : k < 13 ? 5 : 6;
      for (let i = 0; i < count; i++) {
        const a = k * 1.13 + (i / count) * 2 * PI + (r() - 0.5) * 0.5,
          loose = ease(0.72, 1, t);
        const rim = mix(0.05, 0.93, t ** 1.05) * (0.95 + r() * 0.1) + loose * 0.05 * r(),
          top = 0.5 - 0.56 * t ** 1.9 + (r() - 0.5) * 0.07,
          swell = mix(0.16, 0.05, t),
          low = mix(0.1, -0.3, t);
        const rr = e => max(0.02, bez([0.05], [(rim + swell) * 1.62], [rim], e)[0] + loose * 0.07 * ease(0.8, 1, e)),
          hh = e => bez([-0.58], [low - 0.2], [top], e)[0] - loose * 0.05 * ease(0.82, 1, e);
        p.patch(
          9,
          6,
          cup({ r: rr, h: hh, half: mix(1.2, 0.8, t) * (0.92 + r() * 0.2), round: 0.34, ruffle: 0.01 + 0.03 * t, waves: 1.1 + r() * 1.7, phase: r() * 6, lift: 0.9 }),
          A,
          q => spin(q, a),
        );
      }
    }
    p.dome([0, 0.38, 0], [0.085, 0.1, 0.085], B, 8, 3);
    p.dome([0, -0.52, 0], [0.3, -0.14, 0.3], C, 8, 3);
    return [
      p.finish(),
      new Paint()
        .area(A, veins(3, { base: 0.22, mid: 0.5, edge: 0.66, line: 0.06 }))
        .area(B, () => [104, 126, 50])
        .area(C, leafy(4, [60, 92, 40], [120, 150, 80])),
    ];
  },
  lisianthus() {
    const p = new Plant(),
      r = rng(8);
    const layers = [
      [3, 0.24, 0.14, 0.44],
      [4, 0.42, 0.28, 0.46],
      [4, 0.6, 0.46, 0.42],
      [5, 0.78, 0.68, 0.34],
      [5, 0.92, 0.9, 0.2],
    ];
    layers.forEach(([count, R, open, top], k) => {
      for (let i = 0; i < count; i++) {
        const a = k * 0.67 + (i / count) * 2 * PI + (r() - 0.5) * 0.3;
        const o = open * (0.92 + r() * 0.16),
          h = top + (r() - 0.5) * 0.12;
        const curl = 0.05 + k * 0.035;
        const rr = e => max(0.02, bez([0.05], [R * 1.15], [o], e)[0] + ease(0.7, 1, e) * curl),
          hh = e => bez([-0.8], [-0.5], [h], e)[0] - ease(0.78, 1, e) * curl * 1.2;
        p.patch(
          16,
          10,
          cup({ r: rr, h: hh, half: mix(1.4, 1.0, k / 4), round: 0.2, ruffle: 0.03 + 0.03 * r() + 0.01 * k, waves: 1.4 + r() * 1.4, phase: r() * 6, lift: 1 }),
          A,
          q => spin(q, a),
        );
      }
    });
    for (let i = 0; i < 8; i++) {
      const a = i * golden,
        R = 0.03 + 0.03 * r();
      p.rod(t => [cos(a) * R * (1 + t), mix(-0.5, 0.12 + r() * 0.0, t), sin(a) * R * (1 + t)], 0.012, B, 3, 4);
      p.dome([cos(a) * R * 2, 0.12, sin(a) * R * 2], [0.03, 0.03, 0.03], B, 6, 3, 1);
    }
    p.rod(
      t => [0, mix(-1.1, -0.74, t), 0],
      t => 0.05 + 0.05 * t,
      C,
      3,
      7,
    );
    return [
      p.finish(),
      new Paint()
        .area(A, veins(9, { base: 0.36, mid: 0.68, edge: 0.86, line: 0.06, fan: 1.2 }))
        .area(B, () => [214, 196, 104])
        .area(C, leafy(6, [92, 122, 70], [160, 182, 120])),
    ];
  },
  carnation() {
    const p = new Plant(),
      r = rng(17);
    const N = 46;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N,
        s = sqrt(t),
        a = i * golden + (r() - 0.5) * 0.6;
      const o = 0.06 + 0.84 * s * (0.92 + r() * 0.14),
        h = 0.44 - 0.56 * s ** 2.4 + (r() - 0.5) * 0.14,
        half = mix(1.5, 0.6, s) * (0.9 + r() * 0.3),
        ph = r() * 6,
        wv = 2 + r() * 1.1,
        am = 0.06 + 0.035 * r();
      const R = e => max(0.015, bez([0.04], [0.06 + 0.3 * s], [o], e)[0]),
        H = e => bez([-0.55], [mix(0.1, -0.2, s)], [h], e)[0];
      // Frills wave across the petal's face, and the rim is snipped into small teeth.
      p.patch(
        30,
        4,
        (u, v) => {
          const k = Math.round((u + 1) * 15);
          const e = v * (1 - 0.16 * (1 - sqrt(max(0, 1 - u * u * 0.97)))) * (v === 1 ? 1 + (k % 2 ? 0.01 : -0.016) : 1);
          const wave = (am * sin(u * wv * PI + ph) + am * 0.45 * sin(u * wv * 2.3 * PI + ph * 3)) * ease(0.35, 1, v);
          const flat = s ** 1.5;
          const w = half * (0.3 + 0.7 * ease(-0.1, 0.8, v));
          const x = R(e) + wave * (1 - flat * 0.9),
            y = H(e) + wave * (0.2 + flat * 1.15);
          const q = u * w + wave * 0.25;
          return [sin(q) * x, y, cos(q) * x];
        },
        A,
        q => spin(q, a),
      );
    }
    p.dome([0, -0.12, 0], [0.16, 0.14, 0.16], [0.1, 0.05, 0.6, 0.3], 10, 4);
    p.rod(
      t => [0, mix(-1.25, -0.42, t), 0],
      t => 0.1 + 0.12 * ease(0.2, 1, t),
      C,
      4,
      9,
    );
    return [
      p.finish(),
      new Paint()
        .area(A, veins(18, { base: 0.26, mid: 0.52, edge: 0.84, line: 0.05, fan: 1 }))
        .area(B, () => [200, 180, 90])
        .area(C, leafy(4, [92, 122, 80], [150, 176, 120])),
    ];
  },
  gerbera() {
    const p = new Plant(),
      r = rng(33);
    const ring = (count, len, width, rise, curl, start, shift) => {
      for (let i = 0; i < count; i++) {
        const a = ((i + shift + (r() - 0.5) * 0.35) / count) * 2 * PI,
          l = len * (0.95 + r() * 0.09),
          up = rise + (r() - 0.5) * 0.07,
          side = (r() - 0.5) * 0.1,
          w = width * (0.92 + r() * 0.16);
        const path = v => [start + (l - start) * v, -0.05 + up * sin(v * 1.9) * 0.55 - curl * v * v * v];
        const wide = v => w * min(1, 0.42 + v * 1.25) * sqrt(max(0, 1 - max(0, (v - 0.8) / 0.215) ** 2.2)) + 0.002;
        p.patch(4, 8, petal({ path, wide, cup: 0.22, ruffle: 0.004, phase: r() * 6, round: 0, twist: side }), A, q => spin(q, a));
      }
    };
    ring(27, 1.0, 0.098, 0.1, 0.13, 0.12, 0);
    ring(27, 0.92, 0.092, 0.24, 0.1, 0.12, 0.5);
    ring(24, 0.6, 0.06, 0.34, 0.05, 0.14, 0.2);
    // Short frilly petals around the eye, then the eye itself.
    for (let i = 0; i < 70; i++) {
      const a = i * golden,
        R = 0.2 + 0.13 * r(),
        l = 0.1 + 0.05 * r();
      const d = [cos(a), sin(a)];
      const b = [d[0] * R, 0.1 + 0.02 * r(), d[1] * R];
      p.patch(
        2,
        2,
        (u, v) => [b[0] + d[0] * l * v * 0.75 - d[1] * u * 0.017 * (1.1 - v * 0.6), b[1] + l * v * 0.8, b[2] + d[1] * l * v * 0.75 + d[0] * u * 0.017 * (1.1 - v * 0.6)],
        [0, 0.45, 0.72, 0.8],
      );
    }
    p.dome([0, 0.02, 0], [0.235, 0.12, 0.235], B, 22, 6, 0.55);
    for (let i = 0; i < 90; i++) {
      const s = sqrt((i + 0.5) / 90),
        a = i * golden,
        R = 0.215 * s;
      p.dome([cos(a) * R, 0.02 + 0.12 * cos(s * 1.45), sin(a) * R], [0.013, 0.022, 0.013], [0.8, 0.04 + 0.36 * s, 0.84, 0.1 + 0.36 * s], 4, 2, 0.6);
    }
    p.dome([0, -0.1, 0], [0.2, -0.22, 0.2], C, 12, 4);
    p.rod(t => [0, mix(-1.2, -0.26, t), 0], 0.055, C, 3, 8);
    const n = noise2(34),
      g = veins(35, { base: 0.52, mid: 0.7, edge: 0.8, line: 0.045, fan: 0.1 });
    return [
      p.finish(),
      new Paint()
        .area(A, (u, v) => g(u, v) - 0.1 * max(0, 1 - abs(abs(u) - 0.42) * 7) * ease(0.05, 0.3, v))
        .area(B, (u, v) => {
          const m = n(u * 40 + 50, v * 30),
            s = ease(0.1, 0.85, v);
          return [mix(86, 168, s) + m * 46, mix(96, 150, s) + m * 42, mix(34, 52, s) + m * 22];
        })
        .area(C, leafy(4, [78, 108, 58], [136, 162, 96])),
    ];
  },
  dahlia() {
    const p = new Plant(),
      r = rng(12);
    const N = 128;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1),
        a = i * golden,
        s = sqrt(t);
      const len = mix(0.2, 0.86, s ** 1.1) * (0.95 + r() * 0.1),
        lean = mix(0.12, 1.72, s ** 1.25) + (r() - 0.5) * 0.08;
      const b = [0.02 + 0.12 * s, 0.18 - 0.42 * s * s];
      const path = v => {
        const bend = lean - 0.5 * v * (1 - s * 0.8) + 0.1 * v * v;
        return [b[0] + sin(mix(lean * 0.8, bend, 0.6)) * len * v, b[1] + cos(mix(lean * 0.8, bend, 0.6)) * len * v + 0.02 * sin(v * PI)];
      };
      const wide = v => len * mix(0.24, 0.2, s) * sin(PI * min(1, 0.12 + v * 0.9) ** 0.85) ** 0.75 + 0.004;
      p.patch(4, 6, petal({ path, wide, cup: -1.0, ruffle: 0.004, phase: r() * 6, round: 0.0 }), A, q => spin(q, a));
    }
    p.dome([0, -0.3, 0], [0.28, -0.18, 0.28], C, 8, 3);
    return [
      p.finish(),
      new Paint()
        .area(A, veins(14, { base: 0.3, mid: 0.66, edge: 0.86, line: 0.08, fan: 0.4 }))
        .area(B, () => [200, 170, 60])
        .area(C, leafy(4, [60, 92, 40], [120, 150, 80])),
    ];
  },
  anemone() {
    const p = new Plant(),
      r = rng(21);
    for (const [count, k] of [
      [6, 1],
      [6, 0],
    ])
      for (let i = 0; i < count; i++) {
        const a = ((i + k * 0.5) / count) * 2 * PI + (r() - 0.5) * 0.16;
        const len = (k ? 1 : 0.93) * (0.95 + r() * 0.09),
          lift = 0.26 + k * -0.1 + r() * 0.12;
        const path = v => [0.05 + len * 0.95 * v, -0.08 + k * -0.05 + lift * sin(v * 1.5) * v ** 0.7 - 0.1 * v ** 4];
        const wide = v => 0.44 * sin(PI * min(1, v * 0.8 + 0.07) ** 0.9) ** 0.8 * (0.95 + 0.1 * r());
        const w = Array.from({ length: 12 }, (_, j) => wide(j / 11));
        const W = v => {
          const x = clamp(v) * 11,
            j = min(10, floor(x));
          return mix(w[j], w[j + 1], x - j);
        };
        p.patch(
          8,
          10,
          petal({
            path,
            wide: v => 0.44 * sin(PI * min(1, v * 0.8 + 0.07) ** 0.9) ** 0.8 + 0.02,
            cup: -0.22,
            ruffle: 0.022,
            waves: 2 + r() * 2,
            phase: r() * 6,
            round: 0.1,
          }),
          A,
          q => spin(q, a),
        );
      }
    p.dome([0, -0.02, 0], [0.17, 0.19, 0.17], B, 14, 6, 0.6);
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < 26; i++) {
        const a = ((i + ring * 0.33) / 26) * 2 * PI + r() * 0.1,
          R = 0.23 + ring * 0.055 + r() * 0.02,
          h = 0.13 - ring * 0.02 + r() * 0.04;
        p.rod(t => [cos(a) * mix(0.13, R, t), h * sin(t * 1.6), sin(a) * mix(0.13, R, t)], 0.006, B, 2, 3);
        p.dome([cos(a) * R, h, sin(a) * R], [0.024, 0.017, 0.024], B, 5, 2, 1);
      }
    const v0 = veins(23, { base: 0.6, mid: 0.74, edge: 0.88, line: 0.1, fan: 0.9 });
    return [
      p.finish(),
      new Paint()
        .area(A, (u, v) => {
          const ring = 1 - ease(0.2, 0.34, v);
          const g = v0(u, v);
          const q = ring * 0.85;
          return [mix(255 * g, 246, q), mix(255 * g, 244, q), mix(255 * g, 236, q), 1 - q];
        })
        .area(B, (u, v) => {
          const n = noise2(3)(u * 30 + 40, v * 40);
          return [26 + n * 26, 24 + n * 24, 44 + n * 34];
        })
        .area(C, () => [90, 120, 60]),
    ];
  },
  calla() {
    const p = new Plant();
    const tip = u => ease(0.0, 1, 1 - abs(u));
    p.patch(
      34,
      18,
      (u, v) => {
        const a = u * PI * 1.12;
        const front = abs(u);
        const rim = mix(1.0, 0.42, ease(0.0, 1, front)) + 0.3 * max(0, 1 - front * 5) ** 2;
        const h = -1.35 + v * (rim + 1.35);
        const R = 0.1 + 0.2 * v + 0.62 * ease(0.45, 1, v) ** 1.6 * (1 - 0.25 * front) + (front > 0.86 ? 0.04 * (front - 0.86) * 7 : 0);
        const flare = ease(0.75, 1, v);
        const back = 0.3 * max(0, 1 - front * 2.2) * flare;
        return [sin(a) * R, h - flare * 0.12 * (1 - max(0, 1 - front * 4)), cos(a) * R * 0.92 + back];
      },
      A,
    );
    p.rod(
      t => [0.0, mix(-1.0, 0.18, t), 0.02 + 0.03 * t],
      t => 0.055 * (1 - 0.55 * ease(0.8, 1, t)),
      B,
      10,
      8,
    );
    p.rod(
      t => [0, mix(-2.4, -1.2, t), 0],
      t => 0.085 + 0.02 * ease(0.6, 1, t),
      C,
      4,
      9,
    );
    const n = noise2(31),
      g = veins(32, { base: 0.62, mid: 0.76, edge: 0.9, line: 0.035, fan: 0.1 });
    return [
      p.finish(),
      new Paint()
        .area(A, (u, v) => {
          const q = 1 - ease(0.02, 0.34, v + 0.05 * n(u * 9 + 20, 3));
          const x = 255 * g(u, v);
          return [mix(x, 168, q), mix(x, 186, q), mix(x, 104, q), 1 - q];
        })
        .area(B, (u, v) => {
          const m = n(u * 40 + 50, v * 90);
          return [214 + m * 40, 160 + m * 40, 30 + m * 30];
        })
        .area(C, (u, v) => {
          const m = n(u * 6 + 9, v * 3);
          return [110 + m * 30, 140 + m * 24, 64 + m * 20];
        }),
    ];
  },
  // ---- greens: sprigs one unit long, growing up +Y
  ruscus() {
    return branch({
      seed: 41,
      leaves: 23,
      length: 0.25,
      width: 0.075,
      shape: v => sin(PI * v ** 0.72) ** 1.05,
      angle: 0.75,
      fold: 0.16,
      colors: [
        [34, 70, 30],
        [86, 128, 62],
      ],
      droop: 0.12,
    });
  },
  olive() {
    return branch({
      seed: 43,
      leaves: 30,
      length: 0.25,
      width: 0.03,
      shape: v => sin(PI * v ** 0.85) ** 0.8,
      angle: 0.62,
      fold: 0.3,
      colors: [
        [78, 92, 66],
        [150, 160, 126],
      ],
      droop: 0.1,
    });
  },
  eucalyptus() {
    return branch({
      seed: 47,
      leaves: 30,
      length: 0.155,
      width: 0.066,
      shape: v => sin(PI * min(1, v * 0.93 + 0.05)) ** 0.6,
      angle: 0.95,
      fold: 0.1,
      colors: [
        [92, 112, 92],
        [160, 177, 156],
      ],
      droop: 0.14,
      taper: 0.45,
      rib: 0.2,
    });
  },
  fern() {
    const p = new Plant(),
      r = rng(51);
    const S = t => [0.1 * sin(t * 1.6), t, -0.18 * t * t];
    p.rod(S, t => 0.014 * (1 - t * 0.75), B, 10, 5);
    const pairs = 15;
    for (let i = 0; i < pairs * 2; i++) {
      const side = i % 2 ? 1 : -1,
        t = 0.1 + (0.88 * ((i >> 1) + (i % 2) * 0.45)) / pairs,
        b = S(t),
        rest = 1 - (t - 0.1) / 0.92;
      const len = (0.4 * rest ** 0.92 * (0.8 + 0.2 * ease(0.1, 0.24, t)) + 0.012) * (0.93 + r() * 0.14),
        an = mix(0.3, 0.95, 1 - rest ** 0.8) + (r() - 0.5) * 0.08,
        dir = [side * cos(an), sin(an)],
        across = [-side * sin(an), cos(an)];
      const n = max(4, Math.round(len * 30)),
        W = 0.044 * (0.45 + 0.55 * rest),
        wave = (r() - 0.5) * 0.05;
      // Each side leaf is a row of small overlapping lobes on its own rib.
      const at = q => [b[0] + dir[0] * len * q, b[1] + dir[1] * len * q, b[2] - 0.2 * len * q * q + wave * q];
      p.rod(at, 0.006, B, 3, 3);
      for (let k = 0; k <= n; k++)
        for (const s of k === n ? [0] : [-1, 1]) {
          const q = (k + 0.55) / (n + 0.6),
            o = at(q),
            l = W * (1.18 - q * 0.78) * (0.92 + r() * 0.16) * (s === 0 ? 1.1 : 1);
          const way = s === 0 ? [dir[0], dir[1]] : norm([across[0] * s + dir[0] * 0.62, across[1] * s + dir[1] * 0.62, 0]);
          const w = [-way[1], way[0]],
            half = (len / n) * 0.62;
          p.patch(
            2,
            3,
            (u, v) => {
              const x = half * u * sin(PI * min(1, 0.3 + v * 0.68)) ** 0.8;
              return [o[0] + way[0] * l * v + w[0] * x, o[1] + way[1] * l * v + w[1] * x, o[2] + 0.006 * (1 - u * u) - 0.18 * l * v * v + 0.004];
            },
            A,
          );
        }
    }
    return [p.finish(), new Paint(256).area([0, 0, 1, 1], leafy(52, [40, 76, 34], [96, 134, 70], 0.35)).area(B, () => [104, 124, 62])];
  },
  'dusty-miller'() {
    const p = new Plant(),
      r = rng(61);
    for (let k = 0; k < 7; k++) {
      const t = k / 6,
        a = k * golden,
        b = [0.03 * cos(a), 0.12 + 0.5 * t, 0.03 * sin(a)],
        len = mix(0.62, 0.42, t) * (0.92 + r() * 0.16);
      const lean = mix(1.05, 0.35, t);
      p.patch(
        40,
        16,
        (u, v) => {
          const lobes = 0.5 + 0.5 * cos(v * PI * 2 * 4.2);
          const deep = mix(0.32, 1, lobes ** 0.7);
          const env = 0.3 * sin(PI * min(1, v * 0.86 + 0.1)) ** 0.9;
          const side = abs(u);
          const teeth = 0.86 + 0.14 * cos(v * PI * 2 * 13 + side * 3);
          const x = u * len * (0.03 + env * deep * teeth);
          const fw = side * len * env * deep * 0.55;
          const h = len * v * 0.92 + fw * 0.9;
          const bend = lean + 0.55 * v;
          const o = sin(bend) * h,
            y = cos(bend) * h;
          return [x, b[1] + y + 0.1 * side * side * len + 0.012 * sin(v * 40 + u * 9), o];
        },
        A,
        q => {
          const s = spin(q, a);
          return [s[0] + b[0], s[1], s[2] + b[2]];
        },
      );
    }
    p.rod(t => [0, t * 0.7, 0], 0.02, B, 4, 6);
    const n = noise2(63);
    return [
      p.finish(),
      new Paint()
        .area([0, 0, 1, 1], (u, v) => {
          const m = n(u * 60 + 80, v * 80) * 0.5 + n(u * 12 + 30, v * 18) * 0.5;
          const rib = (1 - ease(0, 0.05, abs(u))) * 16;
          return [158 + m * 58 + rib, 170 + m * 56 + rib, 160 + m * 56 + rib];
        })
        .area(B, () => [176, 186, 172]),
    ];
  },
  // ---- fillers
  'babys-breath'() {
    return spray({
      seed: 71,
      heads: 120,
      head: (p, r, c, up) => {
        const s = 0.017 + r() * 0.015;
        for (let i = 0; i < 8; i++) {
          const a = i * golden,
            t = sqrt(i / 7);
          const side = frame(up);
          const dir = norm(up.map((x, k) => x * (1 - t * 0.75) + (side[0][k] * cos(a) + side[1][k] * sin(a)) * (t + 0.15)));
          const w = norm(cross(dir, [0.3, 0.8, 0.1]));
          p.patch(2, 2, (u, v) => c.map((x, k) => x + dir[k] * s * v * 1.1 + w[k] * u * s * 0.52 * sin(PI * min(1, v * 0.8 + 0.2))), A);
        }
      },
      region: [(u, v) => [236 + 14 * v, 236 + 12 * v, 230 + 14 * v], [96, 132, 80]],
      wide: 0.42,
    });
  },
  // One unit wide: a dense tuft of baby's breath, for letters set into the flowers.
  puff() {
    const p = new Plant(),
      r = rng(91);
    const N = 34;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N,
        h = 1 - t * 1.05,
        R = sqrt(max(0, 1 - h * h)),
        a = i * golden;
      const up = norm([cos(a) * R + (r() - 0.5) * 0.35, h + 0.12, sin(a) * R + (r() - 0.5) * 0.35]);
      const o = [cos(a) * R * 0.86, h * 0.62, sin(a) * R * 0.86].map(x => x + (r() - 0.5) * 0.1);
      const s = 0.24 + r() * 0.07;
      const [x, y] = frame(up);
      for (let k = 0; k < 6; k++) {
        const b = (k / 6) * 2 * PI + r() * 0.4,
          d = x.map((q, j) => q * cos(b) + y[j] * sin(b)),
          w = x.map((q, j) => -q * sin(b) + y[j] * cos(b)),
          lift = k % 2 ? 0.62 : 0.25;
        p.patch(
          2,
          2,
          (u, v) =>
            o.map((q, j) => q + d[j] * s * v * (1 - 0.3 * lift) + up[j] * s * (lift * v + 0.1 * v * v) + w[j] * u * s * 0.5 * sin(PI * min(1, v * 0.72 + 0.16)) ** 0.8),
          A,
        );
      }
    }
    for (let i = 0; i < 9; i++) {
      const a = i * golden,
        R = 0.55 + 0.3 * r();
      p.rod(t => [cos(a) * R * (1 - t * 0.3), mix(0.3, -0.5, t), sin(a) * R * (1 - t * 0.3)], 0.02, B, 2, 3);
    }
    return [p.finish(), new Paint(256).area(A, (u, v) => (v < 0.16 ? [214, 222, 190] : [242 + 8 * v, 242 + 7 * v, 238 + 10 * v])).area(B, () => [112, 146, 88])];
  },
  waxflower() {
    return spray({
      seed: 73,
      heads: 46,
      head: (p, r, c, up) => {
        const s = 0.036 + r() * 0.014;
        const [x, y] = frame(up);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 2 * PI + r() * 0.2;
          const d = x.map((q, k) => q * cos(a) + y[k] * sin(a)),
            w = x.map((q, k) => -q * sin(a) + y[k] * cos(a));
          p.patch(
            4,
            3,
            (u, v) => c.map((q, k) => q + d[k] * s * v + up[k] * s * (0.34 * v * v - 0.05 * u * u) + w[k] * u * s * 0.55 * sin(PI * min(1, v * 0.72 + 0.12)) ** 0.8),
            A,
          );
        }
        p.dome(
          c.map((q, k) => q + up[k] * s * 0.02),
          [s * 0.24, s * 0.2, s * 0.24],
          C,
          7,
          3,
          0.6,
        );
      },
      region: [(u, v) => (v < 0.25 ? [222, 140, 164] : [248 - 8 * (1 - v), 216 + 22 * v, 224 + 16 * v]), [92, 120, 60], [176, 74, 100]],
      wide: 0.4,
      needles: true,
    });
  },
  limonium() {
    return spray({
      seed: 79,
      heads: 46,
      head: (p, r, c, up) => {
        const [x, y] = frame(up);
        for (let j = 0; j < 3; j++) {
          const o = c.map((q, k) => q + (x[k] * (r() - 0.5) + y[k] * (r() - 0.5)) * 0.05 + up[k] * (r() - 0.5) * 0.04),
            s = 0.034 + r() * 0.014;
          p.patch(
            10,
            2,
            (u, v) => {
              const a = u * PI,
                R = s * (0.18 + 0.85 * v) * (1 + 0.16 * cos(a * 5));
              return o.map((q, k) => q + up[k] * s * 1.0 * v + (x[k] * cos(a) + y[k] * sin(a)) * R);
            },
            A,
          );
        }
      },
      region: [(u, v) => (v < 0.3 ? [214, 206, 196] : [122 + 30 * v, 92 + 22 * v, 182 + 20 * v]), [104, 132, 78]],
      wide: 0.3,
    });
  },
  astilbe() {
    const p = new Plant(),
      r = rng(83);
    p.rod(
      t => [0, t * 0.98, 0],
      t => 0.012 * (1 - 0.7 * t),
      B,
      8,
      4,
    );
    for (let i = 0; i < 64; i++) {
      const t = 0.3 + (0.68 * i) / 64,
        a = i * golden,
        len = 0.3 * (1 - (t - 0.3) / 0.7) ** 0.9 * (0.8 + r() * 0.4) + 0.02;
      const S = q => [cos(a) * len * q, t + len * 0.75 * q - 0.12 * len * q * q, sin(a) * len * q];
      p.rod(S, 0.004, B, 2, 3);
      const m = max(4, floor(len * 62));
      for (let j = 0; j < m; j++) {
        const q = 0.1 + (0.92 * j) / m,
          c = S(q),
          s = 0.016 + r() * 0.011;
        const d = norm([r() - 0.5, r() - 0.2, r() - 0.5]),
          w = norm(cross(d, [r(), r(), 1]));
        const o = [c[0] + d[0] * s * 0.7, c[1] + d[1] * s * 0.7, c[2] + d[2] * s * 0.7];
        const z = cross(d, w);
        p.patch(2, 1, (u, v) => o.map((x, k) => x + d[k] * s * (v - 0.4) * 1.7 + w[k] * u * s * 0.8), A);
        p.patch(2, 1, (u, v) => o.map((x, k) => x + d[k] * s * (v - 0.4) * 1.7 + z[k] * u * s * 0.8), A);
      }
    }
    const n = noise2(84);
    return [
      p.finish(),
      new Paint(256)
        .area([0, 0, 1, 1], (u, v) => {
          const m = n(u * 20 + 30, v * 20);
          return [206 + m * 44, 112 + m * 64, 142 + m * 56];
        })
        .area(B, () => [110, 96, 70]),
    ];
  },
};
const frame = up => {
  const x = norm(cross(up, abs(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  return [x, cross(up, x)];
};
function branch({ seed, leaves, length, width, shape, angle, fold, colors, droop, taper = 0.3, rib = 0.35 }) {
  const p = new Plant(),
    r = rng(seed);
  const bend = (r() - 0.5) * 0.3 + 0.15;
  const S = t => [bend * t * t * 0.5, t, -droop * t * t];
  p.rod(S, t => 0.014 * (1 - 0.65 * t), B, 10, 6);
  for (let i = 0; i <= leaves; i++) {
    const t = 0.14 + (0.84 * i) / leaves,
      last = i === leaves,
      a = last ? r() : ((i % 2 ? 1 : -1) * PI) / 2 + (r() - 0.5) * 1.3;
    const s = (1 - taper * t) * (0.86 + r() * 0.28) * (last ? 0.8 : 1);
    const lean = last ? 0.05 : angle + (r() - 0.5) * 0.4;
    const b = S(t),
      roll = (r() - 0.5) * 0.7;
    const L = length * s,
      W = width * s;
    p.patch(
      4,
      7,
      (u, v) => {
        const w = W * shape(v) * u,
          z = -fold * abs(w) * 1.2;
        const curl = lean + droop * 2.2 * v * v + 0.15 * sin(v * 3 + i);
        const o = [w * cos(roll), cos(curl) * L * v + z * sin(curl) * -1, sin(curl) * L * v + z * cos(curl) + w * sin(roll)];
        return o;
      },
      A,
      q => {
        const s2 = spin(q, a);
        return [s2[0] + b[0], s2[1] + b[1], s2[2] + b[2]];
      },
    );
  }
  return [p.finish(), new Paint().area([0, 0, 1, 1], leafy(seed + 1, colors[0], colors[1], rib)).area(B, () => colors[0].map((c, k) => c * 0.9 + [40, 20, 0][k]))];
}
function spray({ seed, heads, head, region, wide, needles }) {
  const p = new Plant(),
    r = rng(seed);
  const main = t => [0.05 * sin(t * 2), t * 0.55, 0];
  p.rod(main, t => 0.011 * (1 - 0.4 * t), B, 5, 5);
  const forks = Array.from({ length: 9 }, (_, i) => {
    const a = i * golden,
      t = 0.45 + 0.55 * r(),
      b = main(t),
      R = wide * (0.35 + 0.65 * sqrt((i + 0.5) / 9));
    const e = [cos(a) * R * 0.62, 0.7 + 0.16 * r() - 0.25 * R, sin(a) * R * 0.62];
    p.rod(q => b.map((x, k) => mix(x, e[k], q) + (k === 1 ? 0.05 * sin(q * PI) : 0)), 0.006, B, 4, 4);
    return { b, e };
  });
  for (let i = 0; i < heads; i++) {
    const f = forks[i % forks.length],
      q = 0.45 + 0.6 * r();
    const o = f.b.map((x, k) => mix(x, f.e[k], min(1, q)));
    const a = r() * 2 * PI,
      R = wide * (0.1 + 0.26 * r());
    const c = [o[0] + cos(a) * R, o[1] + 0.09 + 0.16 * r(), o[2] + sin(a) * R];
    p.rod(t => o.map((x, k) => mix(x, c[k], t) + (k === 1 ? 0.02 * sin(t * PI) : 0)), 0.0028, B, 2, 3);
    const up = norm([cos(a) * 0.6 + (r() - 0.5) * 0.5, 1, sin(a) * 0.6 + (r() - 0.5) * 0.5]);
    head(p, r, c, up);
  }
  if (needles)
    for (let i = 0; i < 44; i++) {
      const f = forks[i % 9],
        q = r();
      const b = f.b.map((x, k) => mix(x, f.e[k], q));
      const a = r() * 6.28,
        l = 0.05 + 0.05 * r();
      p.patch(1, 1, (u, v) => [b[0] + cos(a) * l * v + u * 0.003, b[1] + l * v * 0.8, b[2] + sin(a) * l * v], B);
    }
  return [
    p.finish(),
    new Paint(256)
      .area(A, (u, v) => region[0](u, v))
      .area(B, () => region[1])
      .area(C, () => region[2] ?? [200, 200, 90]),
  ];
}
export { make };
