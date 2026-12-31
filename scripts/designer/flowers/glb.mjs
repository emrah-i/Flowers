// Reads a .glb into world-space triangle meshes with images. Works in node and the browser.
const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const types = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
const trs = n => {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1],
    [sx, sy, sz] = n.scale ?? [1, 1, 1],
    [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx,
    2 * (x * y + z * w) * sx,
    2 * (x * z - y * w) * sx,
    0,
    2 * (x * y - z * w) * sy,
    (1 - 2 * (x * x + z * z)) * sy,
    2 * (y * z + x * w) * sy,
    0,
    2 * (x * z + y * w) * sz,
    2 * (y * z - x * w) * sz,
    (1 - 2 * (x * x + y * y)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
};
export function readGlb(ab) {
  const dv = new DataView(ab);
  const jl = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl)));
  const base = 20 + jl + 8;
  const acc = i => {
    const a = json.accessors[i],
      v = json.bufferViews[a.bufferView],
      T = types[a.componentType],
      n = sizes[a.type];
    const off = base + (v.byteOffset ?? 0) + (a.byteOffset ?? 0),
      st = v.byteStride ?? n * T.BYTES_PER_ELEMENT;
    const out = new Float32Array(a.count * n);
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    const nm = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
    if (a.type === 'SCALAR') {
      const o = new Uint32Array(a.count);
      for (let k = 0; k < a.count; k++) o[k] = dv[get](off + k * st, true);
      return o;
    }
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](off + k * st + c * T.BYTES_PER_ELEMENT, true) / nm;
    return out;
  };
  const meshes = [];
  const walk = (ni, m) => {
    const n = json.nodes[ni],
      w = mul(m, trs(n));
    if (n.mesh !== undefined)
      for (const p of json.meshes[n.mesh].primitives) {
        if ((p.mode ?? 4) !== 4) continue;
        const P = acc(p.attributes.POSITION),
          N = p.attributes.NORMAL !== undefined ? acc(p.attributes.NORMAL) : null,
          U = p.attributes.TEXCOORD_0 !== undefined ? acc(p.attributes.TEXCOORD_0) : new Float32Array((P.length / 3) * 2);
        const I = p.indices !== undefined ? acc(p.indices) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
        const C = p.attributes.COLOR_0 !== undefined ? { n: sizes[json.accessors[p.attributes.COLOR_0].type], d: acc(p.attributes.COLOR_0) } : null;
        for (let i = 0; i < P.length; i += 3) {
          const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
          P[i] = w[0] * x + w[4] * y + w[8] * z + w[12];
          P[i + 1] = w[1] * x + w[5] * y + w[9] * z + w[13];
          P[i + 2] = w[2] * x + w[6] * y + w[10] * z + w[14];
          if (N) {
            const [a, b, c] = [N[i], N[i + 1], N[i + 2]];
            const nx = w[0] * a + w[4] * b + w[8] * c,
              ny = w[1] * a + w[5] * b + w[9] * c,
              nz = w[2] * a + w[6] * b + w[10] * c,
              l = Math.hypot(nx, ny, nz) || 1;
            N[i] = nx / l;
            N[i + 1] = ny / l;
            N[i + 2] = nz / l;
          }
        }
        const mat = json.materials?.[p.material] ?? {};
        const pbr = mat.pbrMetallicRoughness ?? {},
          sg = mat.extensions?.KHR_materials_pbrSpecularGlossiness;
        const ti = (pbr.baseColorTexture ?? sg?.diffuseTexture ?? mat.emissiveTexture)?.index;
        meshes.push({
          name: n.name ?? '',
          mat: mat.name ?? '',
          P,
          N,
          U,
          I,
          C,
          color: pbr.baseColorFactor ?? sg?.diffuseFactor ?? [1, 1, 1, 1],
          image: ti === undefined ? -1 : json.textures[ti].source,
          normalImage: mat.normalTexture ? json.textures[mat.normalTexture.index].source : -1,
          alpha: mat.alphaMode ?? 'OPAQUE',
        });
      }
    for (const c of n.children ?? []) walk(c, w);
  };
  const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const r of json.scenes[json.scene ?? 0].nodes) walk(r, id);
  const images = (json.images ?? []).map(im => {
    const v = json.bufferViews[im.bufferView];
    return { type: im.mimeType, data: new Uint8Array(ab, base + (v.byteOffset ?? 0), v.byteLength) };
  });
  return { meshes, images, json };
}
