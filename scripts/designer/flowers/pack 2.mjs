// Packs each flower into one small compressed mesh and one picture: color on the top half, "is it petal" on the lower half.
import fs from 'node:fs';
import { made } from './work.mjs';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { MeshoptSimplifier as MS, MeshoptEncoder as ME } from 'meshoptimizer';
await MS.ready;
await ME.ready;
export async function pack(dest, manifest) {
  fs.mkdirSync(dest, { recursive: true });
  const list = {
    rose: 768,
    bud: 640,
    garden: 768,
    peony: 768,
    peonyb: 640,
    tulip: 640,
    hydrangea: 768,
    lily: 768,
    orchid: 640,
    gerbera: 384,
    sunflower: 640,
    ranunculus: 384,
    lisianthus: 384,
    carnation: 384,
    dahlia: 384,
    anemone: 512,
    calla: 384,
    ruscus: 256,
    olive: 256,
    eucalyptus: 256,
    fern: 256,
    'dusty-miller': 256,
    'babys-breath': 128,
    puff: 96,
    waxflower: 128,
    limonium: 128,
    astilbe: 128,
  };
  const out = {};
  let total = 0;
  for (const [name, size] of Object.entries(list)) {
    const { picture: t, mesh: m } = made(name);
    let P = new Float32Array(m.P),
      N = new Float32Array(m.N),
      U = new Float32Array(m.U),
      I = new Uint32Array(m.I);
    const [map, count] = ME.reorderMesh(I, true, true); // also renumbers I
    const re = (A, k) => {
      const B = new Float32Array(count * k);
      for (let i = 0; i < map.length; i++) if (map[i] !== 0xffffffff) for (let j = 0; j < k; j++) B[map[i] * k + j] = A[i * k + j];
      return B;
    };
    P = re(P, 3);
    N = re(N, 3);
    U = re(U, 2);
    if (count > 65535) throw name;
    let light = I;
    if (I.length / 3 > 3200) {
      const A = new Float32Array(count * 3);
      A.set(N);
      let [L, e] = MS.simplifyWithAttributes(I, P, 3, A, 3, [0.1, 0.1, 0.1], null, 2600 * 3, 0.03, []);
      if (L.length / 3 > 3400) [L, e] = MS.simplifyWithAttributes(I, P, 3, A, 3, [0.02, 0.02, 0.02], null, 2600 * 3, 0.06, ['Permissive']);
      const O = new Uint32Array(L);
      light = O;
    }
    const reach = Math.max(...P.map(Math.abs));
    const bytes = [];
    const plane = vals => {
      let last = 0;
      const lo = [],
        hi = [];
      for (const v of vals) {
        const d = (v - last) & 0xffff;
        last = v;
        const z = ((d << 1) ^ (d & 0x8000 ? 0x1ffff : 0)) & 0xffff;
        lo.push(z & 255);
        hi.push(z >> 8);
      }
      bytes.push(...lo, ...hi);
    };
    for (let k = 0; k < 3; k++) plane(Array.from({ length: count }, (_, i) => Math.round((P[i * 3 + k] / reach) * 32000)));
    for (let k = 0; k < 2; k++) plane(Array.from({ length: count }, (_, i) => Math.round(Math.min(1, Math.max(0, U[i * 2 + k])) * 32000)));
    // normals as two bytes, folded onto an octahedron
    const oct = [[], []];
    for (let i = 0; i < count; i++) {
      let [x, y, z] = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
      const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
      x /= s;
      y /= s;
      z /= s;
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      oct[0].push(Math.round(x * 127) & 255);
      oct[1].push(Math.round(y * 127) & 255);
    }
    for (const o of oct) {
      let l = 0;
      for (const v of o) {
        bytes.push((v - l) & 255);
        l = v;
      }
    }
    plane(I);
    plane(light);
    const z = gzipSync(Buffer.from(bytes), { level: 9 });
    fs.writeFileSync(`${dest}/${name}.mesh`, z);
    const s = Math.sqrt(t.length / 4);
    const rgb = Buffer.alloc(s * s * 3),
      mask = Buffer.alloc(s * s * 3);
    for (let i = 0; i < s * s; i++) {
      for (let j = 0; j < 3; j++) {
        rgb[i * 3 + j] = t[i * 4 + j];
        mask[i * 3 + j] = t[i * 4 + 3];
      }
    }
    const small = b =>
      sharp(b, { raw: { width: s, height: s, channels: 3 } })
        .resize(size, size, { kernel: 'lanczos3' })
        .png()
        .toBuffer();
    const pic = await sharp({ create: { width: size, height: size * 2, channels: 3, background: '#000' } })
      .composite([
        { input: await small(rgb), left: 0, top: 0 },
        { input: await small(mask), left: 0, top: size },
      ])
      .webp({ quality: 74, effort: 6 })
      .toBuffer();
    fs.writeFileSync(`${dest}/${name}.webp`, pic);
    // How high the petals reach at the very middle, where a pin goes in.
    let middle = -1;
    for (let i = 0; i < count; i++) if (Math.hypot(P[i * 3], P[i * 3 + 2]) < 0.13) middle = Math.max(middle, P[i * 3 + 1]);
    out[name] = [count, I.length / 3, light.length / 3, +reach.toFixed(4), +middle.toFixed(2)];
    total += z.length + pic.length;
    console.log(name, out[name].join(' '), (z.length / 1024).toFixed(0) + 'K', (pic.length / 1024).toFixed(0) + 'K');
  }
  fs.writeFileSync(manifest, JSON.stringify(out, null, 0).replace(/\],/g, '],\n  ').replace('{', '{\n  ').replace(/\}$/, '\n}\n'));
  console.log('total', (total / 1024).toFixed(0) + 'K');
}
