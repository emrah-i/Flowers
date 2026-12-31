/** Paper, ribbon, boxes, stems and trimmings, built to fit each bouquet. */
import { random } from '../random';
import { add, clamp, cross, ease, mix, sub, times, unit, type Vec } from './math';
import { ball, curve, join, rod, sheet, withNormals } from './shapes';
import type { Shape } from './engine';
import type { VaseShapeId } from '../../shared/design';

/** The cone a bouquet's paper follows, from the tie outward. */
export type Cone = { /** Height of the tie. */ tie: number; /** Half the width of the tie. */ neck: number; /** How far the paper opens, as an angle from straight up. */ open: number; /** Length from the tie to where the flowers start. */ long: number; /** Folds shared by every sheet, so they nest. */ fold: (direction: number, out: number) => number };
const circle = Math.PI * 2;
/** The shortest way around from one direction to another. */
export const between = (a: number, b: number) => { const d = (a - b) % circle; return d > Math.PI ? d - circle : d < -Math.PI ? d + circle : d; };

/** Folds that start tight at the tie and open into a few soft creases. */
export function folds(seed: number, long: number, crease = 1) {
  const next = random(seed);
  const lines = Array.from({ length: 13 }, (_, i) => ({ at: (i + next() * .8) / 13 * circle, wide: .1 + next() * .16, deep: (next() < .5 ? -1 : 1) * (.35 + next() * .65), from: next() * .5 }));
  const [a, b] = [next() * circle, next() * circle];
  return (direction: number, out: number) => {
    const t = out / long;
    let push = (Math.sin(direction * 21 + a) * .6 + Math.sin(direction * 34 + b) * .4) * .13 * ease(0, .16, t) * (1 - ease(.16, .8, t));
    for (const line of lines) {
      const near = 1 - Math.abs(between(direction, line.at)) / line.wide;
      if (near > 0) push += near * line.deep * .095 * out * ease(line.from - .25, line.from + .5, t);
    }
    // A fold that points inward gives way where the flowers press against it.
    if (push < 0) push *= mix(1, .2, ease(.35, .75, t));
    push += Math.sin(direction * 3 + a) * .02 * out + Math.sin(direction * 5 + out * .35 + b) * .012 * out;
    return push * crease;
  };
}

export type Sheet = { /** Which way its point faces. 0 is toward us. */ turn: number; /** Tie to point. */ reach: number; /** How far it reaches around, to each side. */ wide: number; layer: number; /** Where the point sits, next to the middle. */ tilt?: number; /** How much further it opens than the cone, by direction and distance from the tie. Sheets share it, so they nest instead of cutting through each other. */ bend: (direction: number, out: number) => number; /** Cuts the point off. */ blunt?: number; ridge?: number; wave?: number; /** Lays the pattern of a cloth flat. */ cloth?: boolean };
/** One sheet of paper rolled around the cone without stretching, with a square corner pointing up. */
export function corner(cone: Cone, { turn, reach, wide, layer, bend, tilt = 0, blunt = 0, ridge = 0, wave = 0, cloth = false }: Sheet): Shape {
  const narrow = Math.sin(cone.open);
  const quarter = Math.PI / 4;
  const steps = 26;
  return sheet(40, steps, (u, v) => {
    const direction = (u * 2 - 1) * wide;
    const bent = Math.abs(direction - tilt) * narrow;
    // The top edges of a square seen from its lower corner.
    const edge = Math.min(reach * Math.SQRT1_2 / Math.cos(quarter - Math.min(bent, quarter * 1.7)), reach * (1 - blunt));
    const out = mix(.05, edge, v);
    const world = turn + direction;
    let [r, h] = [0, 0];
    for (let i = 0; i < 8; i++) {
      const at = out * (i + .5) / 8;
      const slope = cone.open + bend(world, at);
      r += Math.sin(slope) * out / 8; h += Math.cos(slope) * out / 8;
    }
    const peak = 1 - clamp(Math.abs(direction - tilt) / (wide * .5));
    const push = layer * (.35 + out / cone.long) + cone.fold(world, out) + ridge * peak * Math.max(0, out - cone.long * .5) + wave * Math.sin(direction * 9 + layer * 20) * ease(.8, 1, v);
    const radius = cone.neck + r + push * Math.cos(cone.open);
    return { at: [Math.sin(world) * radius, cone.tie + h - push * Math.sin(cone.open), Math.cos(world) * radius], uv: cloth ? [Math.sin(direction * narrow) * out + 40, Math.cos(direction * narrow) * out + 40] : [direction * out * narrow, (edge - out) * .8] };
  });
}

export type Collar = { /** Which way its first side faces, and how far around it goes from there. More than a full turn laps over itself. */ from: number; around: number; /** Tie to rim, by direction. */ reach: (direction: number) => number; /** How far it leans out past the cone at its rim, by direction. */ lean: (direction: number) => number; layer: number; /** How far one end lies over the other. */ lap?: number; /** How round the corners of its two ends are, against its height. */ corner?: number; /** Folds the rim over to the inside, this far down. */ hem?: number; /** Lays the pattern of a cloth flat. */ cloth?: boolean };
/** One wide sheet rolled around the bouquet with a smooth, round rim and no corners. */
export function collar(cone: Cone, { from, around, reach, lean, layer, lap = 0, corner: round = .03, hem = 0, cloth = false }: Collar): Shape {
  const narrow = Math.sin(cone.open);
  const [body, turned] = [30, hem ? 9 : 0];
  return sheet(Math.round(around * 34), body + turned, (u, v) => {
    const world = from + u * around;
    const full = reach(world);
    // Its side edges end in a rounded corner instead of a point.
    const side = Math.min(u, 1 - u) * around * narrow * full;
    const curve_ = full * round;
    const edge = full - (side < curve_ ? curve_ - Math.sqrt(curve_ ** 2 - (curve_ - side) ** 2) : 0);
    const step = Math.round(v * (body + turned));
    // Closer steps near the rim, where it bends most.
    const out = mix(.05, edge, step < body ? 1 - (1 - step / body) ** 1.35 : 1);
    let [r, h, slope] = [0, 0, cone.open];
    for (let i = 0; i < 10; i++) {
      const at = out * (i + .5) / 10;
      slope = cone.open + lean(world) * ease(cone.long * .80, full, at);
      r += Math.sin(slope) * out / 10; h += Math.cos(slope) * out / 10;
    }
    slope = cone.open + lean(world) * ease(cone.long * .80, full, out);
    // Gathered at the tie, and nearly smooth by the time it reaches the rim.
    const calm = mix(1, .07, ease(.25, .85, out / full));
    const push = layer * (.35 + out / cone.long) + lap * u * (.3 + out / cone.long) + cone.fold(world, out) * calm + Math.sin(world * 3 + 1.3) * .007 * out + Math.sin(world * 5 + layer * 9) * .004 * out;
    if (step > body) {
      // Over the top in a soft roll, then back down along the inside.
      const roll = .06;
      const bend = Math.min(1, (step - body) / 6) * Math.PI * .96;
      const down = Math.max(0, step - body - 6) / 3 * hem;
      const [ahead, away] = [Math.sin(bend) * roll - down, (Math.cos(bend) - 1) * roll];
      r += Math.sin(slope) * ahead + Math.cos(slope) * away; h += Math.cos(slope) * ahead - Math.sin(slope) * away;
    }
    const radius = cone.neck + r + push * Math.cos(cone.open);
    const along = step > body ? edge + (step - body) / turned * (hem + .27) : out;
    const flatTurn = (world - from) * narrow;
    return { at: [Math.sin(world) * radius, cone.tie + h - push * Math.sin(cone.open), Math.cos(world) * radius], uv: cloth ? [Math.sin(flatTurn) * along + 40, Math.cos(flatTurn) * along + 40] : [world * out * narrow, hem ? 9 : Math.min(edge - out, side)] };
  });
}

export type Flounce = { /** How many folds go around, how deep they are at the rim, and whether they are creased or wavy. */ count: number; deep: number; crease?: boolean;
  /** Where it starts, and tie to rim by direction. */ from?: number; reach: (direction: number) => number; /** How far it leans out past the cone at its rim. */ lean: number; /** Lies flat inside other paper up to here, by direction, and only leans and folds past it. */ flat?: (direction: number) => number; layer: number; phase?: number; /** Lays the pattern of a cloth flat. */ cloth?: boolean };
/** A sheet folded all the way around: sharp pleats like a paper fan, or soft waves like a ruffle. */
export function flounce(cone: Cone, { count, deep, crease = false, from = .05, reach, lean, flat, layer, phase = 0, cloth = false }: Flounce): Shape {
  const narrow = Math.sin(cone.open);
  // How long the strip of paper is before it is folded up.
  const strip = count * 2 * Math.hypot(Math.PI * (cone.neck + Math.sin(cone.open + lean) * reach(0)) / count, deep);
  return sheet(count * (crease ? 12 : 16), 26, (u, v) => {
    // Its ends meet at the back.
    const world = u * circle + Math.PI;
    const full = reach(world);
    const out = mix(from, full, v);
    const edge = flat?.(world);
    const opens = edge ?? cone.long * .55;
    let [r, h] = [0, 0];
    for (let i = 0; i < 10; i++) {
      const slope = cone.open + lean * ease(opens, full, out * (i + .5) / 10);
      r += Math.sin(slope) * out / 10; h += Math.cos(slope) * out / 10;
    }
    const slope = cone.open + lean * ease(opens, full, out);
    // Folds only stand out from the cone, so they never reach the flowers. Soft ones wander a little.
    const wander = crease ? 0 : Math.sin(world * 3 + phase * 2) * .5 + Math.sin(world * 7 + phase) * .3;
    const wave = Math.sin(world * count + phase + wander);
    const fold = (crease ? Math.asin(wave * .985) / Math.PI * 2 : wave) * .5 + .5;
    const push = layer * (.35 + out / cone.long) + fold * deep * (edge === undefined ? ease(.12, 1, out / full) ** (crease ? 1 : 1.7) : .10 + .90 * ease(edge * .94, full, out));
    const radius = cone.neck + r + push * Math.cos(slope);
    return { at: [Math.sin(world) * radius, cone.tie + h - push * Math.sin(slope), Math.cos(world) * radius], uv: cloth ? [u * strip, out + 9] : [world * out * narrow, full - out] };
  });
}

/** The gathered paper below the tie, standing on the table. `soft` rounds off its corners. */
export function skirt(cone: Cone, width: number, seed: number, count = 5, soft = false, cloth = false): Shape {
  const next = random(seed);
  const [a, b] = [next() * circle, next() * circle];
  return join(Array.from({ length: count }, (_, i) => {
    const turn = i / count * circle + next() * .5;
    const [reach, tip] = [cone.tie * (.95 + next() * .05), (next() - .5) * .8];
    return sheet(44, 14, (u, v) => {
      const direction = turn + (u * 2 - 1) * (Math.PI / count) * 1.7;
      const end = reach - (soft ? (u * 2 - 1) ** 6 * cone.tie * .30 : Math.abs(u * 2 - 1 - tip) * cone.tie * .17);
      const down = end * v;
      const fold = Math.abs(Math.sin(direction * 4.5 + a)) * .75 + Math.abs(Math.sin(direction * 7 + b)) * .45 - .6;
      // Measured from the tie, so sheets of different lengths lie on top of each other.
      const t = down / cone.tie;
      const radius = cone.neck * (1 - .06 * Math.sin(t * 3)) + (width - cone.neck) * t ** 1.15 + fold * (.05 + t * width * .17) + i * .045 * (1 + t);
      return { at: [Math.sin(direction) * radius, cone.tie - down, Math.cos(direction) * radius], uv: cloth ? [direction * width * .8 + 40, down + 40] : [direction * radius, end - down] };
    });
  }));
}

/** How a ribbon behaves. Twine is round, everything else is flat. */
export type Cloth = { width: number; /** How far both loops of a bow are tipped up, for the back pair of a double bow. */ tip?: number; twine?: boolean; /** Loose strands instead of one cord: how many, side by side. */ strands?: number; /** How fast whatever it hangs over widens. */ slope?: number; /** Stiff ribbon keeps rounder loops. */ stiff?: number; /** How far below the knot the table is. */ table?: number; /** How far whatever it is tied to stands out past the knot, at a place across and up from it. */ rest?: (x: number, y: number) => number };
/** Flat woven tape along a path: it keeps its width, and only gathers where it is tied. `across` says which way its width runs. */
function tape(path: (t: number) => Vec, across: (t: number) => Vec, width: (t: number) => number, fold: (t: number, side: number) => number, steps = 56, slant = 0): Shape {
  const count = 60;
  const lengths = [0];
  for (let i = 0; i < count; i++) lengths.push(lengths[i] + Math.hypot(...sub(path((i + 1) / count), path(i / count))));
  const long = lengths[count];
  return sheet(14, steps, (u, v) => {
    const side = u * 2 - 1;
    // The end is cut at a slant.
    const t = v * (1 - Math.abs(slant) / long * (.5 + .5 * side * Math.sign(slant)) * v ** 6);
    const at = path(t);
    const ahead = unit(sub(path(Math.min(1, t + .012)), path(Math.max(0, t - .012))));
    const lead = across(t);
    const wide = unit(add(lead, ahead, -(lead[0] * ahead[0] + lead[1] * ahead[1] + lead[2] * ahead[2])));
    // Each point carries its distance from the woven edge, and how far along the ribbon it is.
    return { at: add(add(at, wide, side * width(t) / 2), cross(ahead, wide), fold(t, side)), uv: [(1 - Math.abs(side)) * width(t) / 2, t * long] };
  });
}

/** A hand-tied bow facing us: one pair of loops, a small knot and two ends. `size` is the length of one loop, and `tails` how long the ends hang. */
export function bow(size: number, { width, twine, strands, stiff = .5, slope = 0, table = Infinity, rest, tip = 0 }: Cloth, seed: number, tails: number): Shape {
  const next = random(seed);
  const parts: Shape[] = [];
  const [level, raise] = [Math.cos(tip), Math.sin(tip)];
  const lay = (path: (t: number) => Vec, across: (t: number) => Vec, wide: (t: number) => number, fold: (t: number, side: number) => number, steps?: number, slant?: number) => {
    if (strands) for (let i = 0; i < strands; i++) {
      const [a, b, c] = [next() - .5, next() - .5, next() * 6];
      parts.push(rod(t => add(path(t), [a * .3 + Math.sin(t * 4 + c) * .07, b * .3 + Math.cos(t * 3 + c) * .06, a * .12 + .05]), .026 + next() * .012, 40, 5));
    } else if (twine) for (const [x, y] of [[0, 0], [.1, .08]]) parts.push(rod(t => add(path(t), [x, y, x]), .05, 40, 6));
    else parts.push(tape(path, across, wide, fold, steps, slant));
  };
  for (const way of [-1, 1]) {
    // Each loop leaves the knot behind, rolls over at its end, and comes back lower down in front, so you can see into it.
    const long = size * (.93 + next() * .14);
    const [rise, droop] = [.20 + next() * .12, .26 + next() * .14 - stiff * .08];
    const open = width / long * (.22 + .22 * stiff + next() * .12);
    const deep = .17 + .12 * stiff;
    /** Both sides of a loop move out together, far enough to lie on the paper behind them. */
    const out = (x: number) => {
      if (!rest) return 0;
      const [middle, half] = [(rise * x - (rise + droop) * x * x) * long, open * long + width * .5];
      return Math.max(0, ...[-1, -.5, 0, .5, 1].map(k => { const y = middle + k * half * Math.min(1, .3 + x * 3); return rest(way * (x * long * level - y * raise), x * long * raise + y * level) + .05 + deep * .16 * long * Math.min(1, x * 3); }));
    };
    const point = (x: number, y: number, z: number): Vec => { const [a, b] = [x * long, (y + rise * x - (rise + droop) * x * x) * long]; return [way * (a * level - b * raise), a * raise + b * level, z * long + out(x)]; };
    const path = curve([point(0, .01, .0), point(.16, open * .5, -deep * .10), point(.42, open, -deep * .16), point(.72, open * 1.05, -deep * .05), point(.93, open * .62, deep * .36), point(1.0, -open * .05, deep * .85), point(.90, -open * .72, deep * 1.22), point(.66, -open, deep * 1.28), point(.36, -open * .72, deep * .95), point(.13, -open * .2, deep * .5), point(0, 0, .08)]);
    const [lean, phase] = [.10 + next() * .12, next() * 6];
    const gather = (t: number) => mix(.28, 1, ease(0, .24, t) * ease(1, .74, t));
    const pinch = (t: number) => 1 - ease(.02, .32, t) * ease(1, .66, t);
    lay(path, t => { const a = mix(-.10, .24, t); return [way * (a * level - raise), a * raise + level, mix(.34, -lean, ease(.3, .8, t))]; }, t => width * gather(t),
      (t, side) => width * (.06 * pinch(t) * Math.cos(side * 6 + phase) - .03 * side * side + .022 * Math.sin(side * 2 + t * 7 + phase)));
  }
  if (tails) for (const way of [-1, 1]) {
    const long = tails * (.90 + next() * .2);
    const sway = .25 + next() * .13;
    const start = size * .10;
    // Down over the wrap and, if the end is long enough, out along the table.
    const turn = Math.min(long, table - .06);
    const count = rest ? 24 : 10;
    let hung = 0;
    const path = curve(Array.from({ length: count }, (_, i): Vec => {
      const gone = i / (count - 1) * long;
      // It bends softly where it meets the table.
      const soft = .16;
      const flat = rest ? soft * Math.log(1 + Math.exp(Math.min(40, (gone - turn) / soft))) : Math.max(0, gone - turn);
      const down = gone - flat;
      const t = gone / long;
      const wave = Math.sin(t * 5 + way * .6 + long) * .045 * long * ease(.1, .5, t);
      const x = way * (sway * long * (t * .45 + .55 * ease(0, .55, t)) + flat * .5) + wave * .5;
      // It lies on whatever widens below it, and hangs straight down past whatever doesn’t.
      if (rest) hung = Math.max(hung, ...[-.5, 0, .5].map(side => rest(x + side * width, -down) + .06));
      return [x, -down * (1 - .02 * Math.sin(t * 3)), start + ease(0, .16, t) * size * .10 + (rest ? hung : down * slope) + flat * .85 + Math.abs(wave) * .8 + (flat > .01 ? .02 : 0)];
    }));
    const phase = next() * 6;
    /** Flat on the table, it no longer tips to one side. */
    const up = (t: number) => 1 - ease(turn * .8, turn, t * long);
    lay(path, t => [1, way * .12 * up(t), way * .22 * Math.sin(t * 4 + phase) * (1 - t * .5)], t => width * mix(.34, 1, ease(0, .20, t)),
      (t, side) => width * (.05 * (1 - ease(0, .30, t)) * Math.cos(side * 6 + phase) + .03 * Math.sin(t * 7 + phase) * side - .02 * side * side), 60, way * width * (.55 + next() * .3));
  }
  // The knot: the same ribbon, folded once over the middle.
  const knot = twine ? .2 : width * .23;
  parts.push(sheet(14, 24, (u, v) => {
    const [turn, side] = [v * circle, u * 2 - 1];
    const bulge = 1 - .16 * side * side + .035 * Math.cos(side * 5 + 1);
    return { at: [side * knot * (1 + .12 * Math.cos(turn)) + .06 * width * Math.sin(turn), Math.sin(turn) * knot * 1.25 * bulge, Math.cos(turn) * knot * .8 * bulge + .10 * size], uv: [(1 - Math.abs(side)) * knot + .04, v * 3] };
  }));
  return join(parts);
}

/** One loose end of ribbon laid along a path. `across` says which way its width runs. */
export function streamer(path: (t: number) => Vec, across: (t: number) => Vec, { width, twine }: Cloth, slant = 0): Shape {
  if (twine) return rod(path, .05, 48, 6);
  return tape(path, across, t => width * mix(.45, 1, ease(0, .16, t)), (t, side) => width * (.05 * (1 - ease(0, .25, t)) * Math.cos(side * 6) - .02 * side * side), 60, slant);
}
/** Ribbon wound in a spiral along a handle, from one end of a path to the other. `radius` is half its thickness, then half its width. */
export function wound(path: (t: number) => Vec, out: (t: number) => Vec, radius: readonly [number, number], width: number, long: number, turns: number): Shape {
  return sheet(10, turns * 16, (u, v) => {
    const t = clamp(v + (u - .5) * width / long);
    const [at, face] = [path(t), out(t)];
    const side = cross(unit(sub(path(Math.min(1, t + .01)), path(Math.max(0, t - .01)))), face);
    const a = v * turns * circle;
    const [thin, wide] = radius.map(half => half + .02 + .018 * Math.sin(u * Math.PI));
    return { at: add(add(at, face, Math.cos(a) * thin), side, Math.sin(a) * wide), uv: [(.5 - Math.abs(u - .5)) * width, v * turns * circle * radius[1]] };
  });
}

/** Ribbon or twine wound around something round, `high` inches tall in all. */
export function band(radius: (y: number, turn: number) => number, y: number, high: number, turns: number, seed = 1, twine = false, steps = 144): Shape {
  const next = random(seed);
  const each = high / turns;
  return join(Array.from({ length: turns }, (_, i) => {
    const [slope, phase] = [(next() - .5) * each * .7, next() * 6];
    const middle = y + (i + .5) * each;
    if (twine) return rod(t => { const a = t * circle; const at = middle + Math.sin(a) * slope * .4; return [Math.sin(a) * (radius(at, a) + .05), at, Math.cos(a) * (radius(at, a) + .05)]; }, each * .52, steps / 2, 6);
    return sheet(steps, 8, (u, v) => {
      const a = -u * circle;
      const at = middle + (v - .5) * each * 1.5 + Math.sin(a + phase) * slope;
      const r = radius(at, a) + .03 + .035 * Math.sin(v * Math.PI) + (i % 2) * .015 + .012 * Math.sin(a * 7 + phase);
      return { at: [Math.sin(a) * r, at, Math.cos(a) * r], uv: [(.5 - Math.abs(v - .5)) * each * 1.5, u * circle * r] };
    });
  }));
}

/** Cut stems, spiraled through the tie so the bouquet can stand on its own. */
export function stems(tie: number, neck: number, count: number, length: number, spread: number, seed: number, top = 1.6, flare = 1.5): Shape {
  const next = random(seed);
  return join(Array.from({ length: count }, (_, i) => {
    const r = Math.sqrt((i + .5) / count) * neck * .9;
    const a = i * 2.399963;
    const thick = Math.min(.13, neck / Math.sqrt(count) * .8) * (.7 + next() * .5);
    const end: Vec = [Math.cos(a + .9) * r * spread, tie - length * (.95 + next() * .05), Math.sin(a + .9) * r * spread];
    const start: Vec = [Math.cos(a - .5) * r * flare, tie + top, Math.sin(a - .5) * r * flare];
    return rod(curve([start, [Math.cos(a) * r, tie, Math.sin(a) * r], end]), thick, 8, 7);
  }));
}

/** A hat box with a soft edge, open at the top. `edge` says how far it reaches each way, next to a round one. */
export function box(radius: number, high: number, edge: (x: number, y: number) => number, taper = 1, steps = 180): Shape {
  const lip = .09;
  const outline: [number, number][] = [[0, .02], [radius - .06, .02], [radius, .08], [radius, high * .5], [radius, high - .05], [radius - .03, high], [radius - lip, high], [radius - lip - .03, high - .05], [radius - lip - .03, high - 1.4]];
  return join(outline.slice(1).map((to, i) => sheet(steps, 1, (u, v) => {
    const r = mix(outline[i][0], to[0], v) * mix(taper, 1, mix(outline[i][1], to[1], v) / high) * edge(Math.cos(u * circle), Math.sin(u * circle));
    return { at: [Math.cos(u * circle) * r, mix(outline[i][1], to[1], v), Math.sin(u * circle) * r], uv: [u * circle * r, 9] };
  })));
}

/** A butterfly of open metalwork with a pearl for a body, wings half raised, resting at the middle. About one inch across. */
export function butterfly(): { lace: Shape; body: Shape } {
  const lace: Shape[] = [];
  // Outlines of the front and back wing, from the body around and back.
  const outlines: [number, number][][] = [
    [[.03, .06], [.13, .32], [.32, .55], [.56, .66], [.62, .54], [.55, .32], [.44, .15], [.22, .03], [.03, 0]],
    [[.03, 0], [.22, 0], [.40, -.07], [.46, -.20], [.40, -.36], [.33, -.50], [.27, -.40], [.14, -.24], [.03, -.06]],
  ];
  for (const way of [-1, 1]) for (const outline of outlines) {
    const lift = (x: number, y: number): Vec => [way * x * .86, .03 + x * .62 + x * x * .15, -y];
    const middle = outline.reduce(([a, b], [x, y]) => [a + x / outline.length, b + y / outline.length], [0, 0]);
    const toward = ([x, y]: readonly [number, number], share: number) => lift(mix(middle[0], x, share), mix(middle[1], y, share));
    const edge = curve(outline.map(([x, y]) => lift(x, y)));
    const inner = curve(outline.map(point => toward(point, .70)));
    lace.push(rod(edge, .019, 40, 6), rod(inner, .010, 32, 4));
    // Scrolls fill the space between the two outlines and the middle, like filigree.
    for (let i = 0; i < 7; i++) {
      const t = .10 + i * .128;
      const [from, to, side] = [inner(t), edge(t + .02), inner(Math.min(1, t + .085))];
      lace.push(rod(curve([from, add(from, sub(to, from), .55), to]), .009, 5, 4));
      lace.push(rod(curve([to, add(side, sub(to, side), .55), side, add(side, sub(from, side), .45)]), .009, 8, 4));
      const deep = toward([middle[0], middle[1]], 0);
      const curl = add(deep, sub(from, deep), .55);
      const across = times(sub(side, from), .55);
      lace.push(rod(curve([from, add(curl, across, .9), add(curl, sub(deep, curl), .5), add(curl, across, -.45), curl]), .010, 12, 4));
    }
  }
  lace.push(rod(t => [0, .03 + .02 * Math.sin(t * 3), .24 - t * .46], t => .032 * Math.sin(.35 + t * 2.4), 12, 8));
  for (const way of [-1, 1]) lace.push(rod(curve([[0, .05, -.2], [way * .06, .10, -.30], [way * .15, .14, -.40]]), .007, 6, 4), ball([way * .15, .14, -.40], [.018, .018, .018], 7, 5));
  return { lace: join(lace), body: ball([0, .07, -.02], [.052, .052, .066], 12, 8) };
}

/** An ornate little crown: tall and short points of twisted wire, with stones along the band and at every tip. */
export function crown(radius: number): { metal: Shape; stones: Vec[]; big: Vec[] } {
  const parts: Shape[] = [];
  const [stones, big]: [Vec[], Vec[]] = [[], []];
  const at = (a: number, y: number, r = radius): Vec => [Math.sin(a) * r * (1 + y / radius * .16), y, Math.cos(a) * r * (1 + y / radius * .16)];
  const thick = radius * .024;
  const high = radius * .15;
  for (const y of [0, high]) parts.push(rod(t => at(t * circle, y), thick * 1.25, 72, 7));
  const points = 10;
  const step = circle / points;
  for (let i = 0; i < points; i++) {
    const a = i * step;
    const tall = radius * (i % 2 ? .62 : .96);
    const spot = (x: number, y: number): Vec => at(a + x * step, high + tall * y);
    for (const way of [-1, 1]) {
      // The outer frame, a leaf inside it, and curls where two points meet.
      parts.push(rod(curve([spot(way * .5, 0), spot(way * .46, .22), spot(way * .30, .50), spot(way * .10, .80), spot(0, 1)]), thick, 16, 6));
      parts.push(rod(curve([spot(0, 0), spot(way * .24, .16), spot(way * .20, .36), spot(way * .02, .58)]), thick * .8, 14, 6));
      parts.push(rod(curve([spot(way * .02, .58), spot(way * .13, .66), spot(way * .09, .76), spot(way * .02, .72)]), thick * .7, 10, 5));
      parts.push(rod(curve([spot(way * .5, .05), spot(way * .38, .20), spot(way * .33, .10), spot(way * .40, .06)]), thick * .7, 10, 5));
    }
    parts.push(rod(curve([spot(0, .58), spot(0, 1.04)]), thick * .7, 4, 5));
    big.push(spot(0, 1.07), spot(0, .28));
    stones.push(spot(0, .60), spot(.5, .06), spot(.27, .52), spot(-.27, .52));
  }
  for (let i = 0; i < 40; i++) stones.push(at(i / 40 * circle, high / 2, radius * 1.012));
  return { metal: join(parts), stones, big };
}
/** A cut stone: a few flat faces that catch the light one at a time. */
export function gem(): Shape {
  const { position, index } = ball([0, 0, 0], [1, 1, 1], 7, 5);
  const [points, order] = [new Float32Array(index.length * 3), new Uint16Array(index.length)];
  index.forEach((from, i) => { points.set(position.subarray(from * 3, from * 3 + 3), i * 3); order[i] = i; });
  return withNormals(points, new Float32Array(index.length * 2), order);
}

/** A printed ribbon pulled across the flowers. `along` gives the middle of the ribbon and which way its width runs, from one end (-1) to the other (1). Points carry inches from the start of the words. */
export function sash(along: (t: number) => { at: Vec; wide: Vec }, high: number, words: number): Shape {
  const steps = 96;
  const spots = Array.from({ length: steps + 1 }, (_, i) => along(i / steps * 2 - 1));
  const far = [0];
  for (let i = 1; i <= steps; i++) far.push(far[i - 1] + Math.hypot(...sub(spots[i].at, spots[i - 1].at)));
  const middle = far[Math.round((words + 1) / 2 * steps)];
  return sheet(steps, 6, (u, v) => {
    const i = Math.round(u * steps);
    // The side with the words faces up.
    return { at: add(spots[i].at, spots[i].wide, (.5 - v) * high), uv: [far[i] - middle, (v - .5) * high] };
  });
}

/** A chocolate wrapped in gold foil, in a pleated paper cup. */
export function foil(): { sweet: Shape; cup: Shape } {
  return {
    sweet: sheet(30, 18, (u, v) => {
      const [a, b] = [-u * circle, v * Math.PI];
      // Creases gather toward the seam at the top.
      const crease = 1 + .045 * Math.sin(a * 9 + Math.sin(b * 3) * 2) * Math.sin(b) + .035 * Math.sin(a * 5 + b * 7) + .03 * Math.cos(a * 14 - b * 5) * (1 - v);
      return { at: [Math.sin(b) * Math.cos(a) * crease, .92 + Math.cos(b) * .94 * crease, Math.sin(b) * Math.sin(a) * crease] };
    }),
    cup: sheet(72, 4, (u, v) => { const a = u * circle; const r = .62 + .48 * v + (Math.round(u * 72) % 2 ? .07 : 0) * v; return { at: [Math.sin(a) * r, .02 + v * .72, Math.cos(a) * r] }; }),
  };
}

/** A clear cylinder vase with a heavy foot, and the water in it. */
export function vase(radius: number, high: number): { glass: Shape; rings: Shape; water: Shape; surface: Shape } {
  const wall = (r: number, from: number, to: number) => sheet(56, 8, (u, v) => { const a = u * circle; return { at: [Math.sin(a) * r, mix(from, to, v), Math.cos(a) * r] }; });
  const ring = (r: number, y: number, thick: number) => rod(t => [Math.sin(t * circle) * r, y, Math.cos(t * circle) * r], thick, 64, 8);
  const level = high * .62;
  return {
    glass: join([wall(radius, .02, high), wall(radius * .955, .28, high)]),
    rings: join([ring(radius, high, .055), ring(radius * .985, .06, .06), ring(radius * .9, .26, .05)]),
    water: wall(radius * .95, .28, level),
    surface: sheet(48, 6, (u, v) => { const a = u * circle; return { at: [Math.sin(a) * radius * .95 * v, level + .03 * v ** 8, Math.cos(a) * radius * .95 * v] }; }),
  };
}

export type Vessel = { /** From the middle to the glass at its mouth, and how tall it is. */ mouth: number; high: number; /** Where a ribbon goes around it, and how wide it is there. */ waist: number; at: (y: number) => number; /** How far it reaches in a direction, next to a round one. */ edge: (x: number, y: number) => number; /** Where the inside starts. */ floor: number; /** Where a lid would screw on. */ threads: readonly number[] };
/** The shapes vases come in. Each profile is half its width, against its mouth, at a height from the table to the rim. */
const vessels: Record<Exclude<VaseShapeId, 'cylinder'>, { profile: readonly (readonly [number, number])[]; waist: number; floor: number }> = {
  flared: { profile: [[.60, 0], [.64, .02], [.58, .10], [.55, .30], [.62, .55], [.78, .82], [1, 1]], waist: .42, floor: .06 },
  cube: { profile: [[.96, 0], [1, .025], [1, 1]], waist: .52, floor: .07 },
  jar: { profile: [[1.10, 0], [1.24, .04], [1.27, .12], [1.27, .68], [1.20, .77], [1.02, .84], [.98, .87], [.98, 1]], waist: .87, floor: .05 },
  bowl: { profile: [[.50, 0], [.52, .03], [.42, .08], [.24, .16], [.20, .26], [.30, .34], [.62, .44], [.88, .62], [.98, .82], [1, 1]], waist: .80, floor: .40 },
};
const squared = (x: number, y: number) => { const far = Math.hypot(x, y) || 1; return 1 / (Math.abs(x / far) ** 14 + Math.abs(y / far) ** 14) ** (1 / 14); };
export function vessel(shape: Exclude<VaseShapeId, 'cylinder'>, mouth: number, high: number): Vessel {
  const { profile, waist, floor } = vessels[shape];
  const path = shape === 'cube' ? undefined : curve(profile.map(([r, y]): Vec => [r, y, 0]));
  // Read off the smooth outline, so what is tied around it lies on it.
  const spots = path && Array.from({ length: 120 }, (_, i) => path(i / 119));
  const at = (y: number) => {
    if (!spots) return mouth;
    const i = Math.max(1, spots.findIndex(spot => spot[1] >= clamp(y / high, 0, .999)));
    const [a, b] = [spots[i - 1], spots[i]];
    return mouth * mix(a[0], b[0], clamp((y / high - a[1]) / (b[1] - a[1] || 1)));
  };
  return { mouth, high, waist: waist * high, at, edge: shape === 'cube' ? squared : () => 1, floor: floor * high, threads: shape === 'jar' ? [.915, .955] : [] };
}
/** The vase itself, and the water in it. A solid one has a thick lip and a dark inside. */
export function blown({ mouth, high, at, edge, floor, threads }: Vessel): { outer: Shape; inner: Shape; rings: Shape; water: Shape; surface: Shape } {
  const wall = (radius: (y: number) => number, from: number, to: number, steps = 30) => sheet(120, steps, (u, v) => { const a = u * circle; const y = mix(from, to, v); const r = radius(y) * edge(Math.sin(a), Math.cos(a)); return { at: [Math.sin(a) * r, y, Math.cos(a) * r], uv: [a * r, 9] }; });
  const ring = (r: number, y: number, thick: number) => rod(t => { const a = t * circle; const far = r * edge(Math.sin(a), Math.cos(a)); return [Math.sin(a) * far, y, Math.cos(a) * far]; }, thick, 120, 8);
  const [thin, level] = [mouth * .045 + .03, mix(floor, high, .66)];
  return {
    outer: join([wall(at, .02, high, 48), sheet(120, 1, (u, v) => { const a = u * circle; const r = at(0) * v * edge(Math.sin(a), Math.cos(a)); return { at: [Math.sin(a) * r, .02, Math.cos(a) * r], uv: [0, 9] }; })]),
    inner: wall(y => at(y) - thin, floor, high), rings: join([ring(at(high) - thin * .4, high, .055), ring(at(.05) * .985, .05, .055), ring(at(floor) - thin, floor, .04), ...threads.map(y => ring(at(y * high) + .02, y * high, .035))]),
    water: wall(y => at(y) - thin * 1.05, floor, level),
    surface: sheet(120, 6, (u, v) => { const a = u * circle; const r = (at(level) - thin * 1.05) * v * edge(Math.sin(a), Math.cos(a)); return { at: [Math.sin(a) * r, level + .03 * v ** 8, Math.cos(a) * r] }; }),
  };
}

/** An open box of ten chocolates, 5.4 by 2.6 inches. */
export function chocolates(): { box: Shape; trim: Shape; cups: Shape; dark: Shape; milk: Shape; drizzle: Shape } {
  const [w, d, high] = [2.7, 1.3, .9];
  const panel = (a: Vec, b: Vec, c: Vec): Shape => sheet(1, 1, (u, v) => ({ at: add(add(a, sub(b, a), u), sub(c, a), v), uv: [1, 1] }));
  const walls = [0, .09].flatMap(inset => {
    const [x, z] = [w - inset, d - inset];
    const corners: Vec[] = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z]];
    return corners.map((from, i) => panel(from, corners[(i + 1) % 4], [from[0], high, from[2]]));
  });
  const rim = [[-w, d, w, d], [w, d, w, -d], [w, -d, -w, -d], [-w, -d, -w, d]].map(([a, b, c, e]) => rod(t => [mix(a, c, t) * .985, high, mix(b, e, t) * .97], .05, 2, 6));
  const spots = Array.from({ length: 10 }, (_, i): Vec => [i % 5 - 2, .34, (i < 5 ? -1 : 1) * .57]);
  const sweets = spots.map(at => ball(at, [.36, .46, .36], 18, 8, 0, .62));
  return {
    box: join([...walls, panel([-w, .12, d], [w, .12, d], [-w, .12, -d])]), trim: join(rim),
    cups: join(spots.map(([x, , z]) => sheet(48, 3, (u, v) => { const [a, r] = [u * circle, .30 + .14 * v + (Math.round(u * 48) % 2 ? .025 : 0) * v]; return { at: [x + Math.sin(a) * r, .13 + v * .36, z + Math.cos(a) * r] }; }))),
    dark: join(sweets.filter((_, i) => i % 3 !== 1)), milk: join(sweets.filter((_, i) => i % 3 === 1)),
    drizzle: join(spots.filter((_, i) => i % 3 === 0).map(([x, y, z]) => rod(t => { const [a, b] = [Math.sin(t * 22) * .24, (t - .5) * .5]; return [x + a, y + .02 + .46 * Math.sqrt(Math.max(0, 1 - (a * a + b * b) / .1296)), z + b]; }, .022, 46, 5))),
  };
}

/** A flat plate for words. Points carry inches from its middle. */
export const plate = (wide: number, high: number, curl = .03): Shape => sheet(10, 6, (u, v) => ({ at: [(u - .5) * wide, (v - .5) * high, -curl * wide * (u * 2 - 1) ** 2], uv: [(u - .5) * wide, (v - .5) * high] }));
/** The clip that holds a card to the paper. */
export const clip = (): Shape => rod(curve([[-.09, -.30, .05], [-.09, .20, .05], [0, .30, .05], [.09, .20, .05], [.09, -.42, .05], [0, -.52, .05], [-.05, -.44, -.03], [-.05, .06, -.03], [0, .14, -.03], [.05, .06, -.03], [.05, -.2, -.03]]), .018, 60, 6);
export const pearl = (): Shape => ball([0, 0, 0], [1, 1, 1], 14, 9);

/** Table and backdrop in one sweep, like a photographer's paper roll. */
export function backdrop(size: number): Shape {
  const outline: [number, number][] = [[size * 9, 0], [-size * 2.6, 0], [-size * 3.4, size * .06], [-size * 4.2, size * .34], [-size * 4.9, size * .95], [-size * 5.3, size * 1.9], [-size * 5.5, size * 14]];
  return sheet(1, outline.length - 1, (u, v) => { const [z, y] = outline[Math.round(v * (outline.length - 1))]; return { at: [(u - .5) * size * 24, y, z], uv: [0, 9] }; });
}
