/** Woven baskets: every stake, strand and handle is laid out one by one, the way they are made by hand. */
import type { HandleId, WeaveId } from '../../shared/design';
import { random } from '../random';
import { add, clamp, cross, dot, ease, mix, sub, times, unit, type Vec } from './math';
import { join, sheet } from './shapes';
import type { Shape } from './engine';

const circle = Math.PI * 2;
/** One strand: where it runs, which way its thin side faces, and half its thickness and width. A closed one ends where it starts. */
type Strand = { path: Vec[]; out: Vec[]; thick: number; wide: number; closed?: boolean };

/** Lays every strand in one shape. Each carries its own number and how far along it is, so no two look the same. */
function lay(strands: readonly Strand[], round = 6): Shape {
  const corners = strands.reduce((sum, { path, closed }) => sum + (path.length + (closed ? 1 : 0)) * (round + 1), 0);
  const faces = strands.reduce((sum, { path, closed }) => sum + (path.length - (closed ? 0 : 1)) * round, 0);
  const [position, normal, uv, index] = [new Float32Array(corners * 3), new Float32Array(corners * 3), new Float32Array(corners * 2), new Uint32Array(faces * 6)];
  const turns = Array.from({ length: round + 1 }, (_, k) => [Math.cos(k / round * circle), Math.sin(k / round * circle)]);
  let [corner, face] = [0, 0];
  strands.forEach(({ path, out, thick, wide, closed }, number) => {
    const count = path.length;
    let long = 0;
    for (let row = 0; row < count + (closed ? 1 : 0); row++) {
      const i = row % count;
      const [before, after] = closed ? [path[(i + count - 1) % count], path[(i + 1) % count]] : [path[Math.max(0, i - 1)], path[Math.min(count - 1, i + 1)]];
      const ahead = unit(sub(after, before));
      const flat = unit(add(out[i], ahead, -dot(out[i], ahead)));
      const side = cross(ahead, flat);
      // Loose ends are cut to a blunt point.
      const size = closed || row > 0 && row < count - 1 ? 1 : .2;
      if (row) long += Math.hypot(...sub(path[i], path[(row - 1) % count]));
      for (let k = 0; k <= round; k++, corner++) {
        const [c, s] = turns[k];
        position.set(add(add(path[i], flat, c * thick * size), side, s * wide * size), corner * 3);
        normal.set(unit(add(times(flat, c * wide), side, s * thick)), corner * 3);
        uv.set([number + k / round * .96, long], corner * 2);
        if (row && k < round) {
          const a = corner - round - 1;
          index.set([a, a + 1, corner + 1, a, corner + 1, corner], face);
          face += 6;
        }
      }
    }
  });
  return { position, normal, uv, index };
}

/** A path with the direction it faces at every step. */
type Track = { path: Vec[]; out: Vec[]; closed?: boolean };
/** Rods twisted into a rope, a flat plait of three, or one bent strip, along a path. `size` is about half the finished width. */
function cord({ path, out, closed }: Track, weave: WeaveId, size: number): Strand[] {
  if (weave === 'splint') return [{ path, out, thick: size * .22, wide: size * 1.5, closed }];
  let long = closed ? Math.hypot(...sub(path[0], path[path.length - 1])) : 0;
  for (let i = 1; i < path.length; i++) long += Math.hypot(...sub(path[i], path[i - 1]));
  const strands = weave === 'braided' ? 3 : 4;
  // A closed ring needs whole turns, so its ends meet.
  const turns = Math.max(1, Math.round(long / (size * (weave === 'braided' ? 5.2 : 8))));
  return Array.from({ length: strands }, (_, k) => {
    const spots = path.map((at, i): Vec => {
      const [before, after] = closed ? [path[(i + path.length - 1) % path.length], path[(i + 1) % path.length]] : [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
      const side = unit(cross(unit(sub(after, before)), out[i]));
      const turn = (i / (path.length - (closed ? 0 : 1)) * turns + k / strands) * circle;
      return weave === 'braided' ? add(add(at, out[i], Math.sin(turn * 2) * size * .34), side, Math.sin(turn) * size * .62)
        : add(add(at, out[i], Math.cos(turn) * size * .52), side, Math.sin(turn) * size * .52);
    });
    return { path: spots, out, thick: size * (weave === 'braided' ? .30 : .47), wide: size * (weave === 'braided' ? .46 : .47), closed };
  });
}

export type BasketForm = {
  /** From the middle to the weave at the rim, on a round basket. */ rim: number; high: number; /** How much narrower its foot is. */ taper: number;
  /** How far it reaches in a direction, next to a round one. */ edge: (x: number, z: number) => number;
  weave: WeaveId; handle: HandleId; /** The top of a tall handle. */ peak: number; seed: number;
};
/** From the middle to the weave at any height: a soft flare toward the rim. */
export const wallAt = ({ rim, high, taper }: Pick<BasketForm, 'rim' | 'high' | 'taper'>, y: number) => rim * mix(taper, 1, clamp(y / high) ** .8);
/** How far the weave stands out from the middle of the wall. */
export const weaveDepth = ({ rim, weave }: Pick<BasketForm, 'rim' | 'weave'>) => weave === 'willow' ? willowSize(rim) * 3.3 : weave === 'braided' ? braidSize(rim) * .36 : .13;
/** Half the thickness of a willow rod, and the height of one plait. */
const willowSize = (rim: number) => clamp(rim * .0155, .062, .095);
const braidSize = (rim: number) => clamp(rim * .115, .52, .85);

/** How far inside the wall a tall handle stands. */
const standIn = (form: BasketForm) => weaveDepth(form) + handleSize(form) * (form.weave === 'splint' ? .25 : .75);
/** The tall handle, from inside one end of the basket, over the flowers, to the other. */
export function archOf(form: BasketForm, steps = 120): Track {
  const { high, peak } = form;
  const reach = (y: number) => wallAt(form, y) * form.edge(1, 0) - standIn(form);
  // Its legs go down between the weave and the liner.
  const [foot, rise] = [high - .7, peak - high];
  const path: Vec[] = [];
  const legs = 10;
  for (let i = 0; i < legs; i++) { const y = mix(foot, high, i / legs); path.push([-reach(y), y, 0]); }
  for (let i = 0; i <= steps; i++) {
    const a = i / steps * Math.PI;
    // Straighter at the sides than a circle, so it clears the flowers.
    path.push([-Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .92 * reach(high), high + rise * Math.sin(a) ** .86, 0]);
  }
  for (let i = legs - 1; i >= 0; i--) { const y = mix(foot, high, i / legs); path.push([reach(y), y, 0]); }
  const out = path.map((_, i): Vec => { const ahead = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])); return [-ahead[1], ahead[0], 0]; });
  return { path, out };
}
/** Half the width of a tall handle. */
export const handleSize = (form: Pick<BasketForm, 'rim' | 'weave'>) => clamp(form.rim * .036, .13, .30) * (form.weave === 'braided' ? 1.45 : form.weave === 'splint' ? 1.5 : 1.15);

export function basket(form: BasketForm): { woven: Shape; lining: Shape } {
  const { rim, high, edge, weave, handle } = form;
  const next = random(form.seed * 37 + 11);
  // Even steps along the outline, with the way each one faces.
  const fine = Array.from({ length: 720 }, (_, i): [number, number] => { const a = i / 720 * circle; const r = edge(Math.sin(a), Math.cos(a)); return [Math.sin(a) * r, Math.cos(a) * r]; });
  const far = [0];
  for (let i = 1; i <= 720; i++) far.push(far[i - 1] + Math.hypot(fine[i % 720][0] - fine[i - 1][0], fine[i % 720][1] - fine[i - 1][1]));
  const around = far[720];
  const spots = (count: number) => {
    let i = 0;
    return Array.from({ length: count }, (_, step) => {
      const goal = step / count * around;
      while (far[i + 1] < goal) i++;
      const [from, to] = [fine[i], fine[(i + 1) % 720]];
      const t = (goal - far[i]) / (far[i + 1] - far[i]);
      const [before, after] = [fine[(i + 717) % 720], fine[(i + 4) % 720]];
      const face = unit([-(after[1] - before[1]), 0, after[0] - before[0]]);
      const [x, z] = [mix(from[0], to[0], t), mix(from[1], to[1], t)];
      const way = face[0] * x + face[2] * z < 0 ? -1 : 1;
      return { x, z, out: [face[0] * way, 0, face[2] * way] as Vec };
    });
  };
  const wall = (y: number) => wallAt(form, y);
  /** A ring at some height: `push` moves it out from the wall and up, step by step. */
  const ring = (count: number, y: number, push: (i: number) => readonly [number, number]): Track => {
    const list = spots(count);
    return { closed: true, out: list.map(({ out }) => out), path: list.map(({ x, z, out }, i) => { const [away, up] = push(i); const r = wall(y + up); return [x * r + out[0] * away, y + up, z * r + out[2] * away]; }) };
  };
  const strands: Strand[] = [];
  /** Uprights from the foot to the rim. */
  const stakes = (count: number, thick: number, wide: number, away = 0) => {
    for (const { x, z, out } of spots(count)) {
      const lean = (next() - .5) * .08;
      const path = Array.from({ length: 12 }, (_, i): Vec => { const y = mix(.06, high, i / 11); const r = wall(y); return [x * r + out[0] * away - out[2] * lean * i / 11, y, z * r + out[2] * away + out[0] * lean * i / 11]; });
      strands.push({ path, out: path.map(() => out), thick, wide });
    }
  };
  /** Each strand has a slow wander of its own, like anything bent by hand. */
  const wander = (most: number) => { const [a, b, m, n] = [next() * circle, next() * circle, 2 + Math.floor(next() * 3), 5 + Math.floor(next() * 5)]; return (t: number) => most * (.6 * Math.sin(t * circle * m + a) + .4 * Math.sin(t * circle * n + b)); };
  if (weave === 'willow') {
    const thick = willowSize(rim);
    // An odd number of stakes, so the pattern always closes.
    const count = Math.round(around * rim / clamp(rim * .19, .85, 1.3) / 2) * 2;
    const stake = thick * 1.1;
    stakes(count, stake, stake);
    const rows = Math.round((high - .34) / (thick * 2.06));
    for (let row = 0; row < rows; row++) {
      const y = .22 + (row + .5) / rows * (high - .38);
      const steps = count * 6;
      const [drift, size] = [wander(thick * .22), thick * (.86 + next() * .2)];
      strands.push({ ...ring(steps, y, i => [Math.cos(Math.PI * (i / 6 + row)) * (stake + thick) * 1.02, drift(i / steps)]), thick: size, wide: size * 1.04 });
    }
    const rope = clamp(rim * .028, .11, .18);
    for (const [y, size] of [[.12, rope * .85], [high + rope * .15, rope * 1.15]] as const) strands.push(...cord(ring(count * 8, y, () => [0, 0]), 'willow', size * 1.25));
  } else if (weave === 'braided') {
    const each = braidSize(rim);
    const count = Math.round(around * rim / 1.15);
    stakes(count, .06, .08, -.02);
    const rows = Math.round(high / each);
    const pitch = high / rows;
    for (let row = 0; row < rows; row++) {
      const turns = around * wall((row + .5) * pitch) / (each * 2.5);
      const steps = Math.round(turns * 11);
      const drift = wander(each * .05);
      strands.push(...cord(ring(steps, (row + .5) * pitch, i => [0, drift(i / steps)]), 'braided', pitch * .47));
    }
    // The last plait lies along the top.
    strands.push(...cord(ring(Math.round(around * rim / (each * 2.5) * 11), high, () => [0, .02]), 'braided', pitch * .56));
  } else {
    const strip = clamp(rim * .095, .42, .66);
    const count = Math.round(around * rim / (strip * 1.55) / 2) * 2;
    stakes(count, .026, strip * .44);
    const rows = Math.round((high - .3) / (strip * 1.06));
    const pitch = (high - .3) / rows;
    for (let row = 0; row < rows; row++) {
      const steps = count * 8;
      const drift = wander(.018);
      // Thin wood lies flat over each upright, then slips behind the next.
      strands.push({ ...ring(steps, .16 + (row + .5) * pitch, i => [clamp(Math.cos(Math.PI * (i / 8 + row)) * 1.7, -1, 1) * .058, drift(i / steps)]), thick: .024, wide: pitch * .465 });
    }
    // A hoop inside and out, laced together.
    for (const away of [-.085, .085]) for (const y of [.12, high - .10]) strands.push({ ...ring(200, y, () => [away, 0]), thick: .035, wide: y > 1 ? .19 : .12 });
    const laces = Math.round(around * rim / .75);
    strands.push({ ...ring(laces * 10, high - .10, i => [Math.cos(i / 10 * circle) * .15, Math.sin(i / 10 * circle) * .22]), thick: .022, wide: .05 });
  }
  const size = handleSize(form);
  const plaited = weave === 'braided' ? 8 : 6;
  const shapes = [lay(strands, weave === 'splint' ? 8 : plaited)];
  if (handle === 'tall') {
    const arch = archOf(form, 170);
    const held = cord(arch, weave, size);
    shapes.push(lay(held, 9));
    // Bound to the rim where it goes in.
    const at = wall(high) * edge(1, 0) - standIn(form);
    for (const way of [-1, 1]) {
      const wound = Array.from({ length: 6 * 14 }, (_, i): Vec => { const a = i / 14 * circle; const r = size * (weave === 'splint' ? 1.6 : 1.12) + .02; return [way * at + Math.cos(a) * (weave === 'splint' ? .12 : r), high + .16 + i / 84 * .52, Math.sin(a) * r]; });
      shapes.push(lay([{ path: wound, out: wound.map(([x, , z]) => unit([x - way * at, 0, z])), thick: .035, wide: .05 }]));
    }
  } else if (handle === 'side') {
    // Two loops low enough to hold with flowers above them.
    const y = high * .80;
    const wide = clamp(rim * .30, .9, 1.8);
    for (const way of [-1, 1]) {
      const path = Array.from({ length: 49 }, (_, i): Vec => {
        const a = i / 48 * Math.PI;
        const z = -Math.cos(a) * wide;
        // Where the wall is, this far from the middle of the side.
        let x = wall(y) * edge(1, 0);
        for (let step = 0; step < 12; step++) x = Math.sqrt(Math.max(.01, (wall(y) * edge(x, z)) ** 2 - z * z));
        const lift = Math.sin(a) ** .7;
        return [way * (x - .10 + lift * wide * .72), y - lift * wide * .10, z];
      });
      const out = path.map((_, i): Vec => { const ahead = unit(sub(path[Math.min(48, i + 1)], path[Math.max(0, i - 1)])); return unit(cross(ahead, [way * .10, .99, 0])); });
      shapes.push(lay(cord({ path, out }, weave === 'splint' ? 'willow' : weave, size * (weave === 'splint' ? .62 : .9)), 8));
    }
  }
  // The liner that keeps the water in, just inside the weave.
  const inside = (y: number) => wall(y) - weaveDepth(form) - .05;
  const lining = sheet(120, 6, (u, v) => {
    const [x, z] = [Math.sin(-u * circle), Math.cos(-u * circle)];
    const y = v < .17 ? .1 : mix(.1, high - .12, (v - 1 / 6) * 1.2);
    const r = (v < .1 ? 0 : inside(y)) * edge(x, z);
    return { at: [x * r, y, z * r] };
  });
  return { woven: join(shapes), lining };
}

/** Tissue tucked inside the rim, with its corners falling over the side. */
export function tissue(form: BasketForm, long: number): Shape {
  const next = random(form.seed * 53 + 29);
  const { rim, high, edge } = form;
  const depth = weaveDepth(form);
  return join([0, 1].map(layer => {
    const many = Math.round(clamp(rim * 1.7, 6, 13)) + layer;
    const corners = Array.from({ length: many }, () => [.75 + next() * .5, (next() - .5) * .5]);
    const [a, b] = [next() * circle, next() * circle];
    return sheet(240, 16, (u, v) => {
      const turn = u * circle + Math.PI;
      const place = u * many;
      const [tall, tip] = corners[Math.floor(place) % many];
      // Each sheet hangs down to a corner.
      const fall = long * (.34 + .66 * Math.max(0, 1 - Math.abs(place % 1 - .5 - tip * .4) * 1.9)) * tall * (layer ? .82 : 1);
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      const r = rim * edge(x, z);
      const fold = (Math.sin(turn * Math.round(many * 1.5) + a) * .5 + Math.sin(turn * Math.round(many * 2.4) + b) * .35) * ease(.35, 1, v);
      const over = ease(.12, .42, v);
      const down = Math.max(0, v - .38) / .62;
      return {
        at: [x, z].map(way => way * (r - .30 - depth * .5 + over * (.62 + depth) + down ** .8 * fall * .42 + fold * .16 + layer * .05)).flatMap((value, i) => i ? [high - .55 + ease(0, .30, v) * (.86 + depth * .5) - down ** 1.25 * fall + fold * .04 * (1 - down) + layer * .03, value] : [value]) as Vec,
        uv: [turn * r, (1 - v) * fall],
      };
    });
  }));
}
