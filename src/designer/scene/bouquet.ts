/** Turns a design into a real, three-dimensional bouquet. Pure math, in inches, so it can be tested without a screen. */
import { materials, toppers, typeOf, type ColorId, type Design, type FlowerId, type MaterialId, type MetalId } from '../../shared/design';
import { arrange, edgeOf } from '../arrange';
import { random } from '../random';
import { colorIds, toLinear, type Mesh } from './assets';
import list from './flowers.json';
import { neighbors, rowSize, type Camera, type Shape, type Surface } from './engine';
import { spell } from './letters';
import { add, clamp, cross, dot, ease, mix, sides, sub, times, unit, type Vec } from './math';
import { ball, curve, join, place, rod, sheet, still } from './shapes';
import type { Print } from './print';
import * as made from './wrap';

export type View = 'side' | 'top' | 'free';
/** Where someone has turned a bouquet to: around it, up from the table (both in radians), how close, and how far off the middle, as a share of the picture. */
export type Orbit = { turn: number; lift: number; zoom: number; x: number; y: number };
export const zooms = [1, 5] as const;
/** Keeps the camera above the table, in front of the paper roll, and pointed at the bouquet. */
export function steady({ turn, lift, zoom, x, y }: Orbit): Orbit {
  const near = clamp(zoom, ...zooms);
  const slack = 1 - 1 / near;
  return { turn: turn % (Math.PI * 2), lift: clamp(lift, .06, 1.5), zoom: near, x: clamp(x, -slack, slack), y: clamp(y, -slack, slack) };
}
/** Something to draw: a flower by name, or a shape made for this bouquet. */
export type Piece = { shape: Shape | Mesh; surface: Surface; copies: number[] | Float32Array; /** Words to print on it. */ print?: Print };
export type Bloom = { part: number; at: Vec; up: Vec; r: number };
export type Bouquet = { pieces: Piece[]; blooms: Bloom[]; /** Half the size of everything, and its middle. */ reach: number; center: Vec; /** The points a picture has to fit. */ bounds: Vec[]; within?: [number, number, number, number]; crowd?: Float32Array; light: boolean; view: View; type: Design['type'] };

/** Which scans play each flower: [mesh, share of the blooms, size next to a round bloom, how deep it sits]. */
type Kind = readonly (readonly [mesh: Mesh, share: number, size: number, sink: number])[];
export const kinds: Record<FlowerId, Kind> = {
  rose: [['rose', .82, 1.02, 0], ['bud', .18, .84, .05]], 'garden-rose': [['garden', 1, 1.04, 0]], 'spray-rose': [['rose', .6, 1, 0], ['bud', .4, .86, 0]],
  peony: [['peonyb', .6, .92, .1], ['peony', .4, 1.04, .1]], ranunculus: [['ranunculus', 1, 1, .05]], tulip: [['tulip', 1, .98, -.25]], lisianthus: [['lisianthus', 1, 1, 0]],
  carnation: [['carnation', 1, 1.04, .05]], hydrangea: [['hydrangea', 1, 1.04, .25]], lily: [['lily', 1, 1.06, -.1]], orchid: [['orchid', 1, 1.04, -.15]], calla: [['calla', 1, .84, -.3]],
  dahlia: [['dahlia', 1, 1.04, 0]], anemone: [['anemone', 1, 1.04, -.2]], gerbera: [['gerbera', 1, 1.02, -.1]], sunflower: [['sunflower', 1, 1.02, 0]],
};
/** Every flower file a design needs. */
export const meshesFor = (pieces: readonly Piece[]) => [...new Set(pieces.flatMap(piece => typeof piece.shape === 'string' ? [piece.shape] : []))];

/** Dark petals swallow light instead of passing it on, and pale ones pass on more. */
const deep: Partial<Record<ColorId, number>> = { white: 1.12, cream: 1.05, red: .78, burgundy: .62, fuchsia: .9, purple: .85, navy: .8, black: .8 };
/** Flowers with flat, open faces lie over and under each other instead of pressing side by side. */
const open_: readonly FlowerId[] = ['lily', 'orchid', 'gerbera', 'sunflower', 'anemone'];
export const petal: Surface = { kind: 'petal', through: .32, depth: .15, shine: .12, rough: .6 };
export const leaf: Surface = { kind: 'petal', through: .3, depth: .1, shine: .35, rough: .5 };
const tone = (id: MaterialId, at = 0) => toLinear(materials[id].tones[at]);
export const metal = (id: MetalId): Surface => ({ kind: 'plain', color: id === 'gold' ? [.83, .56, .22] : [.74, .75, .78], metal: true, rough: .42, shine: 1 });
const gold = metal('gold');
export const stone: Surface = { kind: 'plain', color: [.93, .95, 1], metal: true, rough: .30, shine: 1.5 };
/** Ink that shows up on a color: metal foil on dark, a deep tone on light. */
const inkOn = ([r, g, b]: Vec, id: MetalId): Vec => {
  const light = r * .3 + g * .6 + b * .1;
  if (light < .22) return toLinear(id === 'gold' ? '#eccb84' : '#eceaf0');
  return light < .55 ? toLinear(id === 'gold' ? '#43260c' : '#26242b') : toLinear(id === 'gold' ? '#7d5423' : '#4a474e');
};
export const pearly: Surface = { kind: 'plain', color: [.86, .82, .76], rough: .22, shine: 1.6, through: .2 };
export const cardSurface: Surface = { kind: 'paper', color: tone('white'), edge: { color: toLinear('#c99a4a'), width: .035 }, rough: .7, shine: .1 };
const stemGreen: Surface = { kind: 'plain', color: toLinear('#5f7a42'), rough: .55, shine: .25, grain: .22, scale: .5 };

export function paperSurface(paper: Design['paper'], color: MaterialId, trim: MaterialId = 'gold'): Surface {
  const base = tone(color);
  switch (paper) {
    case 'gilded': case 'edged': return { kind: 'paper', color: base, edge: { color: paper === 'edged' ? tone(trim) : toLinear('#c99a4a'), width: .13 }, rough: .5, shine: .35, through: .1, grain: .07, scale: 1.6 };
    case 'kraft': return { kind: 'paper', color: toLinear('#c59b6c'), rough: .75, shine: .12, through: .1, grain: .16, scale: .8 };
    case 'tissue': return { kind: 'paper', color: base, rough: .7, shine: .12, through: .5, depth: .5, solid: .95, grain: .26, scale: 1.7 };
    case 'film': return { kind: 'paper', color: [.93, .95, .96], rough: .28, shine: 4, solid: .2, grain: .2, scale: 2.4, edge: { color: [.97, .98, 1], width: .04 } };
    case 'mesh': return { kind: 'paper', color: base, rough: .5, shine: .6, through: .3, solid: .6, grain: .1 };
    default: return { kind: 'paper', color: base, rough: .55, shine: .3, through: .12, grain: .1, scale: 1.5 };
  }
}
export function clothSurface(ribbon: Design['ribbon'], color: MaterialId): Surface {
  const base = tone(color);
  switch (ribbon) {
    case 'velvet': return { kind: 'ribbon', color: times(base, .74), rough: .95, shine: .25, through: .03, grain: .05, scale: .25 };
    case 'organza': return { kind: 'ribbon', color: base, rough: .6, shine: .3, through: .5, solid: .46 };
    case 'grosgrain': return { kind: 'ribbon', color: base, rough: .85, shine: .08, through: .08, ribs: 9 };
    case 'twine': return { kind: 'plain', color: toLinear('#b98f59'), rough: .9, shine: .05, ribs: 5 };
    // Satin has a soft, wide sheen in its own color, never a white glare.
    default: return { kind: 'ribbon', color: base, rough: .52, shine: .8, through: .16, grain: .02, scale: .6 };
  }
}

/** How each type holds its flowers: how far the dome curves down, and how uneven it is. */
const domes: Record<Design['type'], readonly [curve: number, loose: number]> = {
  wrapped: [.98, .2], grand: [1.08, .05], box: [.72, .08], round: [1.32, .06], garden: [1.12, .42], cascade: [1.05, .22], arm: [1, .3], posy: [1.26, .1], boutonniere: [.8, .1], corsage: [.9, .1],
};
/** How long a sprig is next to the bouquet, how far it shows past the flowers, and how it takes the light. */
const plants: Record<string, readonly [length: number, past: number]> = {
  eucalyptus: [1.15, .30], ruscus: [1.05, .25], olive: [1.1, .30], fern: [1.05, .26], 'dusty-miller': [.52, .16],
  'babys-breath': [.85, .11], waxflower: [.8, .10], limonium: [.8, .09], astilbe: [.8, .14],
};

export function compose(design: Design, view: View = 'side'): Bouquet {
  const type = typeOf(design);
  const next = random(design.seed * 131 + 17);
  const tiny = type.base === 'pin' ? 1.02 : type.base === 'wrist' ? .92 : Infinity;
  const places = arrange(design).map(item => item.r > tiny ? { ...item, r: tiny * (.8 + .2 * tiny / item.r) } : item);
  if (type.base === 'pin') places.forEach((item, i) => {
    // The main bloom sits in front, and the others peek out behind it.
    const [x, y] = [[0, .35], [-.72, -.75], [.78, -.6], [-.1, -1.45], [.95, -1.6]][i];
    Object.assign(item, { x: x * tiny, y: y * tiny, r: item.r * (i ? .8 : 1) });
  });
  if (type.base === 'wrist') { const room = 2.5 / Math.max(1, ...places.map(({ x }) => Math.abs(x))); for (const item of places) { item.x *= Math.min(1, room); item.y *= Math.min(.6, room); } }
  const [bend, loose] = domes[type.id];
  const pieces: Piece[] = [];
  const blooms: Bloom[] = [];
  let within: Bouquet['within'];
  const bounds: Vec[] = [];
  const count = places.length;
  const light = count > 34;
  const furthest = Math.max(.35, ...places.map(({ x, y }) => Math.hypot(x, y)));
  const outer = places.reduce((sum, { r }) => sum + r, 0) / count;
  /** A box that isn’t round holds its flowers nearly flat, so they meet its edge all the way around. */
  const shaped = type.base === 'box' && design.boxShape !== 'round';
  const edge = (x: number, y: number) => edgeOf(design.boxShape, x, y);
  /** Radius of the ball the flowers sit on. */
  const ball_ = Math.max(furthest / (shaped ? .34 : bend), outer * .9);
  const lean = Math.min(bend, furthest / ball_);
  /** Half the width of the flowers. */
  const wide = Math.sin(Math.min(lean, Math.PI / 2)) * ball_ + outer * .85;
  const count10 = Math.sqrt(count);

  // ---- where the flowers stand
  const vase = type.base === 'paper' && design.paper === 'vase';
  const paper = type.base === 'paper' && design.paper !== 'none' && !vase;
  const small = type.base === 'pin' || type.base === 'wrist';
  /** The box, from its middle to its side. */
  const boxWide = shaped ? Math.max(...places.map(({ x, y }) => Math.hypot(x, y) / edge(x, y))) + outer * .60 : wide - outer * .72;
  const neck = small ? .16 : clamp(.2 * count10 + .15, .5, 1.5);
  const long = wide * (type.id === 'grand' ? 1.02 : 1.2);
  const tie = paper ? clamp(wide * .66, 2.4, 6.2) : clamp(wide * .95, 3.6, 7);
  const open = Math.atan((wide * .97 - neck) / long);
  /** Height of the outermost flowers' feet. */
  let rim = paper ? tie + long : tie + Math.max(1.4, wide * .62);
  const boxHigh = clamp(boxWide * 1.12 * (shaped ? .85 : 1), 3.2, 7.5);
  if (type.base === 'box') rim = boxHigh + outer * .3;
  /** A vase holds the stems up, so the flowers start just above its mouth. */
  const [glass, mouth] = [clamp(wide * 1.22, 4.2, 9), clamp(wide * .42, 1.05, 3)];
  if (vase) rim = glass + outer * .35;
  const middle: Vec = [0, rim - Math.cos(lean) * ball_ - (paper ? outer * .3 : 0), 0];

  /** Puts a spot from the flat plan onto the dome. */
  let spot = (x: number, y: number): { at: Vec; up: Vec } => {
    const d = Math.hypot(x, y);
    const angle = Math.min(d / ball_, 1.75);
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const up: Vec = d < 1e-6 ? [0, 1, 0] : [x / d * s, c, y / d * s];
    return { at: add(middle, up, ball_), up };
  };
  const flat = view === 'top';
  /** How far forward a cascade’s handle stands, to sit under its flowers. */
  const grip = type.id === 'cascade' && !flat ? ball_ * .42 : 0;
  /** How high a cascade hangs, so its lowest flower clears the table. */
  const perch = Math.max(...places.map(({ y }) => y)) + 2.8 + (design.green === 'none' ? 0 : 1);
  if (type.id === 'cascade') {
    // The face tips toward us, and the lowest flowers hang from it. From above, the bouquet lies on its back.
    const tip = flat ? .12 : .82;
    const start = 1.02 - (flat ? .5 : 0);
    const heart: Vec = [0, flat ? ball_ * .55 : perch, 0];
    const hang: Vec = flat ? [0, -.10, 1] : [0, -1, .10];
    spot = (x, y) => {
      const side = clamp(x / ball_, -1.3, 1.3);
      const down = tip + Math.min(y / ball_, start);
      const over = Math.max(0, y - start * ball_);
      const facing: Vec = [0, Math.cos(down), Math.sin(down)];
      const along: Vec = unit([0, mix(-Math.sin(down), hang[1], ease(0, ball_ * .8, over)), mix(Math.cos(down), hang[2], ease(0, ball_ * .8, over))]);
      const out = over ? unit(cross([1, 0, 0], along)) : facing;
      const face: Vec = out[1] + out[2] < 0 ? times(out, -1) : out;
      const width = ball_ * mix(1, .55, ease(0, ball_, over));
      const angle = clamp(x / width, -1.25, 1.25);
      const base = add(add(heart, facing, ball_), along, over);
      const up = unit(add(times(face, Math.cos(over ? angle : side)), [1, 0, 0], Math.sin(over ? angle : side)));
      const r = over ? width : ball_;
      return { at: add(add(base, face, -r), up, r), up };
    };
  } else if (type.id === 'arm') {
    const half = Math.max(...places.map(({ y }) => Math.abs(y)));
    const across = Math.max(1, ...places.map(({ x }) => Math.abs(x)));
    const turn = -.42;
    spot = (x, y) => {
      const angle = clamp(x / across, -1.2, 1.2) * .95;
      const up = unit([Math.sin(angle) * .8, Math.cos(angle) * .8, -.62 - .35 * (1 - (y + half) / (2 * half + .01))]);
      const at: Vec = [x * .95, .9 + Math.cos(angle) * across * .75, y * .92 - 2.5];
      const spin = ([a, b, c]: Vec): Vec => [a * Math.cos(turn) + c * Math.sin(turn), b, -a * Math.sin(turn) + c * Math.cos(turn)];
      return { at: spin(at), up: spin(up) };
    };
  } else if (type.id === 'corsage') {
    const ring = 1.25;
    spot = (x, y) => { const angle = x / (ring + .55); const up = unit([Math.sin(angle), Math.cos(angle), y * .45]); return { at: [Math.sin(angle) * (ring + .4), ring * 2 - ring + Math.cos(angle) * (ring + .4), y * .8], up }; };
  } else if (type.id === 'boutonniere') {
    spot = (x, y) => { const up = unit([x * .32, 1, y * .3 - .35]); return { at: [x * .9, .75, y * .9 - .6], up }; };
  }

  // ---- blooms
  const lists = new Map<string, { mesh: Mesh; surface: Surface; copies: number[] }>();
  const put = (mesh: Mesh, surface: Surface, numbers: number[]) => {
    const known = lists.get(mesh);
    if (known) known.copies.push(...numbers); else lists.set(mesh, { mesh, surface, copies: [...numbers] });
  };
  /** The middle of every bloom, for pins. */
  const middles: { at: Vec; up: Vec; r: number }[] = [];
  const crowding: { at: Vec; up: Vec; r: number; flat: boolean }[] = [];
  const sparkle = design.extras.includes('glitter') ? { all: 1, half: .5, some: .2 }[design.glitter] : 0;
  const bloom = (flower: FlowerId, color: ColorId, at: Vec, up: Vec, r: number) => {
    const kind = kinds[flower];
    let pick = next();
    const [mesh, , size, sink] = kind.find(([, share]) => (pick -= share) < 0) ?? kind[0];
    const scale = r * size * (.96 + next() * .08);
    const high = scale * (.95 + next() * .1);
    middles.push({ at: add(at, up, high * Math.max(list[mesh as 'rose'][4], mesh === 'tulip' ? .4 : 0) - sink * r), up, r });
    put(mesh, type.base === 'box' ? { ...petal, over: true } : petal, place(add(at, up, -sink * r), up, next() * Math.PI * 2, [scale, high, scale], [colorIds.indexOf(color) + rowSize * (crowding.push({ at, up, r, flat: open_.includes(flower) })), .95 + next() * .1, (deep[color] ?? 1) * (.93 + next() * .1), (middles.length * .618034) % 1 < sparkle ? 1 : 0]));
  };
  for (const item of places) {
    const { flower, color } = design.parts[item.part];
    const { at, up } = spot(item.x, item.y);
    const upright = flower === 'tulip' || flower === 'calla' || flower === 'orchid' || flower === 'lily';
    const wander = small ? .12 : upright ? .1 : .16 + loose * .3;
    const along: Vec = type.id === 'arm' && upright ? unit(add([up[0] * .55, up[1] * .4, up[2]], [-.42 * -Math.sign(up[2] || -1) * 0, 0, -.8])) : up;
    const face = unit(add(add(along, [next() - .5, (next() - .5) * .5, next() - .5], wander * 2), [0, 1, 0], type.id === 'arm' || small || type.id === 'cascade' ? 0 : upright ? .7 : .12));
    const raised = add(at, up, (next() - .5) * 2 * loose * item.r);
    if (paper) {
      // Flowers near the edge rest on the paper instead of going through it: a little higher, then a little closer in.
      const out = Math.hypot(raised[0], raised[2]);
      const need = tie + (out + item.r * .9 - neck) / Math.tan(open);
      if (need > raised[1]) {
        raised[1] += Math.min(need - raised[1], item.r * .55);
        const room = neck + (raised[1] - tie) * Math.tan(open) - item.r * .9;
        if (room < out && out > 0) { const pull = Math.max(room, out - item.r * .5) / out; raised[0] *= pull; raised[2] *= pull; }
      }
    }
    // Wide flowers rest on the edge of the box, so their petals don’t go through its side.
    if (type.base === 'box') raised[1] += Math.max(0, Math.hypot(item.x, item.y) / edge(item.x, item.y) + item.r - boxWide) * .45;
    blooms.push({ part: item.part, at: raised, up: face, r: item.r });
    if (flower === 'spray-rose') {
      // One stem carries a few small roses.
      const [x, z] = [unit(cross(face, [.3, .2, .9])), unit(cross(unit(cross(face, [.3, .2, .9])), face))];
      const start = next() * 6.28;
      for (let i = 0; i < 4; i++) {
        const [a, out] = [start + i * 2.1, i < 3 ? .52 : 0];
        const side = add(times(x, Math.cos(a)), z, Math.sin(a));
        if (i < 3) bloom(flower, color, add(add(raised, side, out * item.r), face, (next() - .5) * .3 * item.r), unit(add(face, side, .5)), item.r * (.50 + next() * .07));
        else bloom(flower, color, add(raised, face, item.r * .22), face, item.r * .42);
      }
    } else bloom(flower, color, raised, face, item.r);
  }
  // ---- where neighbors meet, so their petals press together. One leans a little over the other.
  const crowd = new Float32Array((crowding.length + 1) * neighbors * 4);
  crowding.forEach((a, i) => {
    crowding.flatMap((b, j) => { const far = Math.hypot(...sub(b.at, a.at)) / (a.r + b.r); return i !== j && far > .05 && far < 1.08 ? [{ b, j, far }] : []; })
      .sort((one, other) => one.far - other.far).slice(0, neighbors).forEach(({ b, j }, k) => {
        const [first, last] = [Math.min(i, j), Math.max(i, j)];
        const over = ((first * 37 + last * 101) % 19 / 9 - 1) * (a.flat && b.flat ? 1.2 : .45);
        const away = unit(sub(b.at, a.at));
        const wall = unit(add(away, unit(add(a.up, b.up)), i < j ? over : -over));
        const soft = Math.min(a.r, b.r) * .30;
        const meet = add(times(a.at, b.r / (a.r + b.r)), b.at, a.r / (a.r + b.r));
        crowd.set([...times(wall, 1 / soft), dot(meet, wall) / soft], ((i + 1) * neighbors + k) * 4);
      });
  });
  const top = blooms.reduce((most, { at, r }) => Math.max(most, at[1] + r * .5), 0);
  for (const { at, r } of blooms) for (const step of [[r, 0, 0], [-r, 0, 0], [0, r * .6, 0], [0, 0, r], [0, 0, -r]] as Vec[]) bounds.push(add(at, step));

  // ---- gaps between flowers, biggest first
  const gaps: { x: number; y: number }[] = [];
  const free = Array.from({ length: 420 }, (_, i) => {
    const [r, a] = [Math.sqrt((i + .5) / 420) * (furthest + outer * .5), i * 2.399963];
    const [x, y] = type.id === 'arm' || type.id === 'cascade' || type.id === 'corsage' ? [Math.cos(a) * r * .5, Math.sin(a) * r] : [Math.cos(a) * r, Math.sin(a) * r];
    return { x, y, room: Math.min(...places.map(item => Math.hypot(item.x - x, item.y - y) / item.r)) };
  }).filter(({ x, y, room }) => room < 1.7 && (!shaped || Math.hypot(x, y) < (boxWide - outer * .55) * edge(x, y)));
  /** `apart` is how much spreading out counts, next to filling the widest gap. */
  const nextGap = (apart = .55) => {
    let best = free[0], score = -Infinity;
    for (const point of free) {
      const alone = Math.min(2.2, ...gaps.map(other => Math.hypot(other.x - point.x, other.y - point.y) / outer));
      const worth = Math.min(point.room, 1.25) + alone * apart + next() * .05;
      if (worth > score) [best, score] = [point, worth];
    }
    gaps.push(best);
    return best;
  };
  /** How far a stem would cut into the flowers on its way. */
  const cuts = (foot: Vec, up: Vec, length: number) => blooms.reduce((sum, { at, up: face, r }) => {
    const heart = add(at, face, r * .2);
    return sum + Math.max(0, r * .9 - Math.hypot(...sub(add(foot, up, clamp(dot(sub(heart, foot), up), 0, length)), heart)));
  }, 0);
  type Stem = [foot: Vec, up: Vec, length: number];
  /** Tries a stem a little to each side, and keeps the one that slips between the flowers. */
  const clearest = (around: number, stem: (a: number) => Stem) => [0, .07, -.07, .14, -.14, .21, -.21, .28, -.28].map(turn => stem(around + turn))
    .map(one => ({ one, cut: cuts(...one) })).reduce((best, other) => other.cut < best.cut - .02 ? other : best).one;
  const sprig = (mesh: Mesh, foot: Vec, up: Vec, length: number, fat = 1) => {
    put(mesh, leaf, place(foot, up, next() * Math.PI * 2, [length * fat, length, length * fat], [0, 1, .88 + next() * .22, 0]));
    bounds.push(add(foot, up, length * .93));
  };

  // ---- leaves low between the flowers, and a dark heart, so no gap shows through
  if (!small) {
    const dark: Surface = { kind: 'plain', color: [.012, .022, .008], rough: 1 };
    if (type.id === 'arm') { /* Lies open on the table, so there is nothing to hide. */ } else if (type.id === 'cascade') {
      const heart = blooms.map(({ at, up, r }) => ({ at: add(at, up, -r * 1.15), r: r * .9 }));
      pieces.push({ shape: ball([0, 0, 0], [1, 1, 1], 8, 6), surface: dark, copies: heart.flatMap(({ at, r }) => place([at[0], Math.max(at[1], r * .75), at[2]], [0, 1, 0], 0, r * .8)) });
    } else if (shaped) pieces.push({ shape: sheet(90, 5, (u, v) => {
      const a = -u * Math.PI * 2;
      const [x, y] = [Math.cos(a), Math.sin(a)];
      const r = v * boxWide * .97 * edge(x, y);
      return { at: add(spot(x * r, y * r).at, [0, -outer * .95, 0]) };
    }), surface: dark, copies: still() });
    else pieces.push({ shape: ball(middle, times([1, 1, 1], ball_ - outer * .95), 28, 14, 0, Math.min(1, (lean + .15) / Math.PI)), surface: dark, copies: still() });
    const leaves = Math.round(clamp(count * (type.id === 'arm' ? .5 : type.id === 'cascade' ? 1.3 : .9), 6, 60));
    for (let i = 0; i < leaves; i++) {
      const { x, y } = i < leaves * .5 ? nextGap() : free[Math.floor(next() * free.length)];
      const { at, up } = spot(x, y);
      const out = unit(add(up, [next() - .5, next() - .5, next() - .5], shaped ? .5 : 1.5));
      sprig('ruscus', add(add(at, up, -outer * (i < leaves * .5 ? .95 : 1.2)), out, -outer * .5), out, outer * (1.25 + next() * .4), 1.25);
    }
    if (type.base === 'box') for (let i = 0; i < 26; i++) {
      const a = (i + next() * .6) / 26 * 6.283;
      // A low collar just inside the edge. It leans out over the rim, under the outermost flowers.
      const [steep, long] = [.7 + next() * .5, outer * (1.05 + next() * .45)];
      sprig('ruscus', ...clearest(a, a => {
        const [x, z] = [Math.cos(a), Math.sin(a)];
        const side = boxWide * edge(x, z);
        return [[x * side * .84, boxHigh - .30, z * side * .84], unit([x, steep, z]), long];
      }), 1.25);
    }
    gaps.length = 0;
  } else {
    // A few leaves behind the blooms, so they sit in something.
    const many = type.base === 'wrist' ? 9 : 4;
    for (let i = 0; i < many; i++) {
      const a = type.base === 'wrist' ? i / many * 6.283 + next() * .4 : -Math.PI / 2 + (i - 1.5) * .55;
      const { at, up } = spot(Math.cos(a) * furthest * .62, Math.sin(a) * furthest * (type.base === 'wrist' ? .3 : .5));
      const out = unit(add([Math.cos(a), 0, Math.sin(a)], up, type.base === 'wrist' ? .35 : .12));
      sprig('ruscus', add(at, up, -.42), out, (type.base === 'wrist' ? 1.45 : 1.6) + next() * .3, 1.2);
    }
  }

  // ---- greenery and filler
  const size = wide + outer;
  const reachUp = (plant: string) => plants[plant][0] * clamp(size, 2.4, 9.5);
  if (design.green !== 'none') {
    const [, past] = plants[design.green];
    const plenty = design.greenAmount === '2';
    const length = small ? 2.4 : reachUp(design.green);
    if (small) for (let i = 0; i < (plenty ? 5 : 3); i++) {
      const [x, y] = type.id === 'corsage' ? [(i % 2 ? 1 : -1) * (furthest * .35 + next()), (next() - .5) * .8] : [(i - 1) * .35, -.35];
      const { at, up } = spot(x, y);
      const out: Vec = type.id === 'corsage' ? unit([x, -.15 + next() * .3, (next() - .5) * .8]) : unit([(i - (plenty ? 2 : 1)) * .32, .12, -1]);
      sprig(design.green, add(add(at, up, -.45), out, -.4), out, length * (.8 + next() * .3));
    } else {
      const wild = type.id === 'garden' ? 1.35 : type.id === 'cascade' ? 1.15 : 1;
      const around = Math.round((plenty ? 13 : 7) * (type.id === 'cascade' ? .7 : 1) * clamp(size / 6, .8, 1.35));
      for (let i = 0; i < around; i++) {
        // A loose ring that leans out past the edge.
        const a = (i + next() * .7) / around * Math.PI * 2;
        const past_ = furthest + outer * (paper || type.base === 'box' ? 0 : .5);
        const edge = type.id === 'arm' || type.id === 'cascade' ? places[Math.floor(next() * count)] : { x: Math.cos(a) * past_, y: Math.sin(a) * past_ };
        const { at, up } = spot(edge.x, edge.y);
        if (type.id === 'arm') {
          // Every stem runs up from the tie, so none ends in the air.
          const { at: held } = spot(0, Math.max(...places.map(({ y }) => y)) + outer * 1.6);
          const tip = add(add(at, up, outer * (.2 + next() * .7)), [next() - .5, 0, next() - .5], outer * 1.3);
          const way = unit(sub(tip, [held[0], .4, held[2]]));
          sprig(design.green, add(tip, way, outer * .7 - length), way, length);
          continue;
        }
        const lift = type.id === 'box' || paper ? .42 : .06;
        const out = type.id === 'cascade' ? unit(add([up[0] * 1.3, up[1] * .4 - (flat ? 0 : .5), up[2] * .5 + (flat ? .5 : 0)], [next() - .5, 0, next() - .5], .5)) : unit(add(up, [0, 1, 0], lift + (next() - .3) * .35));
        const tall = length * (.8 + next() * .35);
        if (paper || type.base === 'box') {
          // Inside a rim, stems rise from within and lean over it. Shorter in front, so the flowers stay in view.
          const front = ease(.1, .95, Math.sin(a));
          const tip = Math.min(open, .7) * (.35 + next() * .5) + front * (paper ? -.1 : .35);
          // Paper folds in toward the front, so stems there stand straighter and stay inside it.
          const inward = paper ? ease(-.35, .45, Math.sin(a)) : 0;
          const shows = (outer * .95 + past * size * (.35 + next() * .75) * (shaped ? .45 : 1)) * (1 - front * .5);
          if (front < .8 || next() < .5) sprig(design.green, ...clearest(a, a => {
            const lean = tip * (1 - .7 * inward);
            const way = unit([Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)]);
            const from = shaped ? boxWide * edgeOf(design.boxShape, Math.cos(a), Math.sin(a)) * .74 : wide * (.76 - .10 * inward);
            return [add([Math.cos(a) * from, rim - (paper ? outer * .3 : 0), Math.sin(a) * from], way, shows - length), way, length];
          }));
          continue;
        }
        // A cascade is thin, so its stems start just under the flowers instead of poking out behind.
        if (type.id === 'cascade') sprig(design.green, add(at, up, -outer * .8), out, tall * .62);
        else {
          // It comes out from under the outermost flowers, and stays short in front of the bow.
          const shows = past * size * wild * (.75 + next() * .6) * (1 - .55 * ease(.55, .95, Math.sin(a)));
          const rise = lift + (next() - .3) * .35;
          sprig(design.green, ...clearest(a, a => {
            const { at, up } = spot(Math.cos(a) * past_, Math.sin(a) * past_);
            const way = unit(add(up, [0, 1, 0], rise));
            // Long enough to reach the hand, and never out the other side.
            const long = Math.min(tall, shows + Math.hypot(at[0], at[2]) / Math.max(.3, Math.hypot(way[0], way[2])));
            return [add(at, way, shows - long), way, long];
          }));
        }
      }
      for (let i = 0; i < (plenty ? 7 : 3); i++) {
        const { x, y } = nextGap();
        const { at, up } = spot(x, y);
        const tall = length * (.7 + next() * .2) * (type.id === 'cascade' ? .5 : 1);
        sprig(design.green, add(at, up, outer * (.55 + next() * .55) - tall), unit(add(up, [next() - .5, 0, next() - .5], .3)), tall);
      }
    }
  }
  if (design.filler !== 'none') {
    const [, past] = plants[design.filler];
    const plenty = design.fillerAmount === '2';
    const ring = design.fillerAmount === '3';
    const length = small ? 1.7 : clamp(reachUp(design.filler) * .8, 2.6, 5.2);
    const wanted = small ? (plenty ? 4 : 2) : Math.round((plenty ? 1 : ({ waxflower: .40, limonium: .32 } as Record<string, number>)[design.filler] ?? .52) * clamp(count * .6 + 4, 6, 26));
    if (ring) {
      // A soft collar all the way around, just outside the flowers.
      const around = Math.round(clamp((wide + outer) * 6.283 / 1.05, 14, 64));
      for (let i = 0; i < around; i++) {
        const a = (i + next() * .5) / around * 6.283;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const far = shaped ? boxWide * edge(x, y) - outer * .1 : furthest + outer * .45;
        const { at, up } = spot(x * far, y * far);
        const out = unit(add(add(up, [x, 0, y], paper || type.base === 'box' ? .15 : .5), [0, 1, 0], (paper ? .75 : type.base === 'box' ? .9 : .2) + next() * .3));
        const tall = length * (.62 + next() * .16);
        sprig(design.filler, add(add(at, up, outer * .1), out, outer * .75 + next() * outer * .25 - tall), out, tall, 1.25);
      }
    } else for (let i = 0; i < wanted; i++) {
      const { x, y } = nextGap(1);
      const { at, up } = paper || type.base === 'box' ? spot(x * .88, y * .88) : spot(x, y);
      const tall = length * (.85 + next() * .3);
      sprig(design.filler, add(at, up, (small ? .55 : outer * .5 + past * size * (.4 + next() * .5)) - tall), unit(add(add(up, [next() - .5, .1, next() - .5], .22), [0, 1, 0], paper || type.base === 'box' ? .7 * Math.hypot(x, y) / furthest : 0)), tall, small ? 1 : 1.15);
    }
  }
  for (const { mesh, surface, copies } of lists.values()) pieces.push({ shape: mesh, surface, copies });

  // ---- paper, box, stems and ribbon
  const cloth = clothSurface(design.ribbon, design.ribbonColor);
  const twine = design.ribbon === 'twine';
  /** Real ribbon widths, in inches, with the bow each one makes. Big bouquets take a little more. */
  const [inches, loops] = { slim: [.42, 1.15], classic: [.82, 1.75], wide: [1.35, 2.5], grand: [2.15, 3.6] }[design.ribbonSize];
  const roomy = clamp(.62 + wide * .062, .72, 1.3);
  const ribbon = { width: inches * roomy, twine, stiff: { satin: .45, velvet: .6, organza: .75, grosgrain: .8, twine: .5 }[design.ribbon] };
  /** A bow at a point, facing out. */
  const tieAt = (at: Vec, loop: number, tail: number, facing: Vec = [0, 0, 1], up: Vec = [0, 1, 0], width = ribbon.width, slope = 0, table = Infinity, surface = cloth) => {
    if (design.tie === 'knot' && !small && surface === cloth) return;
    const shape = made.bow(loop, { ...ribbon, width, slope, table }, design.seed + 5, design.tie === 'tails' && surface === cloth ? tail * 1.75 : tail);
    const x = unit(cross(up, facing));
    const y = cross(facing, x);
    pieces.push({ shape, surface, copies: [x[0], y[0], facing[0], at[0], x[1], y[1], facing[1], at[1], x[2], y[2], facing[2], at[2], 1, 1, 1, 0] });
    for (const step of [[loop, 0, 0], [-loop, 0, 0]] as Vec[]) bounds.push(add(add(at, x, step[0]), y, step[1]));
    // Where the ends lie on the table.
    const ends = design.tie === 'tails' ? tail * 1.75 : tail;
    if (table < Infinity) bounds.push(add([at[0], Math.max(0, at[1] - ends), at[2]], facing, Math.max(0, ends - table) * .9 + Math.min(ends, table) * slope + .3));
  };

  if (paper) {
    const cone: made.Cone = { tie, neck, open, long: Math.hypot(wide * .97 - neck, long), fold: made.folds(design.seed + 3, Math.hypot(wide * .97 - neck, long), { film: .7, mesh: .8, tissue: 1.2 }[design.paper as string] ?? 1) };
    const high = (top - tie) / Math.cos(open);
    const outside = paperSurface(design.paper, design.paperColor, design.ribbonColor);
    const inside: Surface = { ...paperSurface(['gilded', 'edged'].includes(design.paper) && design.liner === design.paperColor ? design.paper : 'tissue', design.liner, design.ribbonColor), solid: 1 };
    const grand = type.id === 'grand';
    const [front, back] = [cone.long * (grand ? 1.15 : 1.08), high * 1.1];
    within = [tie, neck - .12, Math.tan(open), tie + cone.long * Math.cos(open) * (grand ? 1.02 : .99)];
    const reach = (turn: number) => mix(front, back, ease(.18, 1, Math.abs(turn) / Math.PI) ** .8);
    /** Every sheet opens the same way in the same direction: wide in front, and nearly straight up behind. */
    const bend = (less: number) => (direction: number, out: number) => {
      const behind = Math.abs(made.between(direction, 0)) / Math.PI;
      return (mix(grand ? .10 : .42, .04, ease(.1, .75, behind)) - less) * ease(cone.long * .7, Math.max(reach(behind * Math.PI), cone.long * 1.2), out);
    };
    const sheets: Shape[] = [];
    const lining: Shape[] = [];
    const points = grand ? 9 : 6;
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < points; i++) {
      const turn = ((i + (layer ? .5 : 0)) / points * 2 - 1) * Math.PI + (next() - .5) * .16;
      const behind = Math.abs(turn) / Math.PI;
      const wideAround = Math.PI / points * (grand ? 1.9 : 1.75);
      sheets.push(made.corner(cone, {
        turn, reach: reach(turn) * (layer ? .93 : 1) * (.96 + next() * .08), wide: wideAround, layer: .14 + (layer ? 0 : .36) + (i % 2) * .17,
        tilt: (next() - .5) * wideAround * .35, bend: bend((layer ? .03 : 0) - (i % 2) * .015), blunt: behind < .3 ? .12 : 0, ridge: behind > .3 ? .02 : 0,
      }));
    }
    for (let i = 0; i < 6; i++) {
      const turn = (i + .25) / 6 * 2 * Math.PI - Math.PI;
      const wideAround = Math.PI / 6 * 1.7;
      lining.push(made.corner(cone, { turn, reach: reach(turn) * (Math.abs(turn) > 1 ? .97 : 1.03), wide: wideAround, layer: -.04 + (i % 2) * .05, tilt: (next() - .5) * wideAround * .5, bend: bend(.06 - (i % 2) * .015), wave: .05 }));
    }
    const shapes = join(sheets);
    const lined = join(lining);
    pieces.push({ shape: lined, surface: inside, copies: still() }, { shape: shapes, surface: outside, copies: still() },
      { shape: made.skirt(cone, Math.max(neck + .5, wide * .46), design.seed + 9), surface: outside, copies: still() });
    // Every tip of the paper has to fit in the picture.
    for (const { position } of [shapes, lined]) for (let i = 0; i < position.length; i += 3) if (position[i + 1] > tie + cone.long * .5) bounds.push([position[i], position[i + 1], position[i + 2]]);
    const foot = Math.max(neck + .5, wide * .46);
    bounds.push([foot, 0, 0], [-foot, 0, 0], [0, 0, design.tie === 'tails' ? foot * 1.9 : foot * 1.15]);
    pieces.push({ shape: design.tie === 'knot' ? made.band(() => neck + .2, tie - ribbon.width * .75, ribbon.width * 1.5, twine ? 8 : 2, design.seed, twine) : made.band(() => neck + .2, tie - ribbon.width * .36, ribbon.width * .72, twine ? 4 : 1, design.seed, twine), surface: cloth, copies: still() });
    tieAt([0, tie, neck + .3], loops * roomy, tie * .74, [0, 0, 1], [0, 1, 0], ribbon.width, (Math.max(neck + .5, wide * .46) - neck) / tie * 1.45, tie);
  } else if (type.base === 'box') {
    const radius = boxWide;
    const side = (_: number, turn: number) => radius * edge(Math.sin(turn), Math.cos(turn));
    // The straight-sided shapes come closest to the middle somewhere along a side.
    within = [0, radius * Math.min(...Array.from({ length: 48 }, (_, i) => edge(Math.cos(i * .1309), Math.sin(i * .1309)))) - .12, 0, boxHigh + (shaped ? .02 : 0)];
    pieces.push({ shape: made.box(radius, boxHigh, edge), surface: { kind: 'plain', color: tone(design.paperColor), rough: .5, shine: .35 }, copies: still() });
    const at = boxHigh * .56;
    pieces.push({ shape: made.band((y, turn) => side(y, turn) + .01, at - ribbon.width * .5, ribbon.width, twine ? 4 : 1, design.seed, twine), surface: cloth, copies: still() });
    tieAt([0, at, side(at, 0) + .16], Math.min(loops * roomy, radius * .62), at * .74, [0, 0, 1], [0, 1, 0], ribbon.width, 0, at);
    for (let i = 0; i < 12; i++) { const [x, z] = [Math.cos(i * .5236), Math.sin(i * .5236)]; const r = radius * edge(x, z); bounds.push([x * r, 0, z * r], [x * r, boxHigh, z * r]); }
  } else if (vase) {
    const { glass: walls, rings, water, surface } = made.vase(mouth, glass);
    const clear: Surface = { kind: 'plain', color: [.86, .92, .92], rough: .14, shine: 2, solid: .05, glass: true, shadow: false };
    pieces.push({ shape: made.stems(glass, mouth * .74, Math.round(clamp(count * 1.1, 9, 40)), glass - .4, .8, design.seed, 1.2), surface: stemGreen, copies: still() },
      { shape: water, surface: { kind: 'plain', color: [.72, .84, .80], rough: .2, shine: .8, solid: .08, glass: true, shadow: false }, copies: still() },
      { shape: surface, surface: { kind: 'plain', color: [.80, .90, .88], rough: .1, shine: 2, solid: .22, shadow: false }, copies: still() },
      { shape: walls, surface: clear, copies: still() }, { shape: rings, surface: { ...clear, solid: .55, glass: false }, copies: still() });
    for (let i = 0; i < 14; i++) {
      const a = (i + next() * .5) / 14 * 6.283;
      const out = unit([Math.cos(a), .4 + next() * .35, Math.sin(a)]);
      pieces.push({ shape: 'ruscus', surface: leaf, copies: place([Math.cos(a) * mouth * .55, glass + .1, Math.sin(a) * mouth * .55], out, next() * 6, wide * (.62 + next() * .2), [0, 1, .85, 0]) });
    }
    const at = glass * .84;
    pieces.push({ shape: made.band(() => mouth + .03, at - ribbon.width * .35, ribbon.width * .7, twine ? 5 : 1, design.seed, twine), surface: cloth, copies: still() });
    tieAt([0, at, mouth + .18], loops * roomy * .85, at * .40, [0, 0, 1], [0, 1, 0], ribbon.width * .85, 0, at);
    bounds.push([0, 0, mouth], [mouth, 0, 0], [-mouth, 0, 0]);
  } else if (type.id === 'arm') {
    // Long stems run from every bloom through one tie.
    const { at: foot } = spot(0, Math.max(...places.map(({ y }) => y)) + outer * 1.6);
    const { at: far } = spot(0, Math.max(...places.map(({ y }) => y)) + outer * 1.6 + 1);
    const down = unit([far[0] - foot[0], 0, far[2] - foot[2]]);
    const knot: Vec = add([foot[0], neck * .9 + .1, foot[2]], down, 2.2);
    const side = unit(cross([0, 1, 0], down));
    const parts = blooms.map(({ at, up }, i) => {
      const [a, r] = [i * 2.399963, Math.sqrt((i + .5) / count) * neck * .85];
      const through = add(add(knot, side, Math.cos(a) * r), [0, 1, 0], Math.sin(a) * r);
      const end = add(add(add(knot, down, 5.6 + next() * .9), side, Math.cos(a + .6) * r * 2.4), [0, 1, 0], Math.max(-knot[1] + .16, Math.sin(a + .6) * r * 1.2 - .3));
      bounds.push(end);
      return rod(curve([add(at, up, -.5), add(add(at, up, -1.1), sub(through, at), .35), through, end]), .12, 14, 7);
    });
    pieces.push({ shape: join(parts), surface: stemGreen, copies: still() });
    const wound = made.band(() => neck + .06, -.9, 1.8, twine ? 11 : 3, design.seed, twine);
    const [x, z] = [side, cross(side, down)];
    pieces.push({ shape: wound, surface: cloth, copies: [x[0], down[0], z[0], knot[0], x[1], down[1], z[1], knot[1], x[2], down[2], z[2], knot[2], 1, 1, 1, 0] });
    tieAt(add(knot, [0, 1, 0], neck + .16), loops * 1.1, 3.4, unit(add([0, 1, 0], down, .25)), times(down, -1), inches * 1.15);
  } else if (type.id === 'boutonniere') {
    const from: Vec = [0, .42, -.1];
    const to: Vec = [.1, .16, 2.6];
    const path = curve([from, [.02, .24, .9], to]);
    pieces.push({ shape: rod(path, .13, 14, 9), surface: stemGreen, copies: still() });
    // Ribbon wound snugly down the stem, each turn over the last.
    if (!twine) pieces.push({ shape: sheet(28, 80, (u, v) => { const p = path(mix(.20, .74, v)); const a = u * 6.283; const r = .148 + .026 * ((v * 6 + u) % 1); return { at: [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]], uv: [.2, a * r] }; }), surface: { ...cloth, solid: 1 }, copies: still() });
    else pieces.push({ shape: join(Array.from({ length: 7 }, (_, i) => rod(t => { const p = path(.24 + i * .085 + t * .07); const a = t * 6.283; return add(p, [Math.cos(a) * .15, Math.sin(a) * .15, 0]); }, .035, 20, 6))), surface: cloth, copies: still() });
    if (design.tie !== 'knot') tieAt([.05, .36, 1.1], .85, design.tie === 'tails' ? .9 : .8, unit([0, 1, .15]), [0, 0, -1], .34);
    // The pin that holds it on.
    pieces.push({ shape: rod(t => [.42 + t * .25, .07, .5 + t * 1.7], .018, 2, 6), surface: { ...gold, color: [.75, .75, .78] }, copies: still() }, { shape: made.pearl(), surface: pearly, copies: place([.42, .1, .5], [0, 1, 0], 0, .1) });
    bounds.push(to);
  } else if (type.id === 'corsage') {
    const ring = 1.25;
    // The wristband stands on its edge, with the flowers on top.
    const hoop = made.band(() => ring, -.45, .9, 1, design.seed);
    pieces.push({ shape: hoop, surface: twine ? { ...cloth, ribs: 7 } : cloth, copies: [1, 0, 0, 0, 0, 0, 1, ring + .12, 0, 1, 0, 0, 1, 1, 1, 0] });
    tieAt([0, ring * 2 - .30, .66], 1.05, design.tie === 'tails' ? 1.1 : .85, unit([0, .35, 1]), [0, 1, 0], .5);
    bounds.push([-ring, ring, 0], [ring, ring, 0], [0, 0, .5]);
  } else {
    // Bridal bouquets and bare bunches: a bound handle with the stems showing below.
    const cascade = type.id === 'cascade';
    const heart = cascade ? (flat ? undefined : perch) : tie;
    if (heart !== undefined) {
      const bound = type.base === 'handle' ? clamp(tie * .55, 2, 3.6) : ribbon.width * 1.5;
      const high = cascade ? 0 : rim;
      const here = still();
      here[11] = grip;
      const base = cascade ? heart - ball_ * .4 - bound : tie - bound * .55;
      const length = cascade ? bound + 1.1 : tie;
      pieces.push({ shape: made.stems(cascade ? base + bound * .55 : tie, neck, Math.round(clamp(count * 1.1, 9, 44)), cascade ? bound * .55 + 1.1 : length, cascade ? 1.1 : 1.65, design.seed, cascade ? bound * .4 : high - tie + .6, cascade ? .9 : 1.5), surface: stemGreen, copies: here });
      pieces.push({ shape: made.band(y => neck * (.98 + .1 * ((y - base) / bound - .4) ** 2) + .05, base, bound, twine ? Math.round(bound * 7) : Math.max(3, Math.round(bound / .62)), design.seed, twine), surface: design.ribbon === 'organza' ? { ...clothSurface('satin', design.ribbonColor), shine: .4 } : cloth, copies: here });
      // A collar of leaves hides where the stems meet the flowers.
      if (!cascade) for (let i = 0; i < 12; i++) {
        // They pass just under the outermost flowers.
        const from = base + bound + .2;
        const steep = clamp((rim - outer * .8 - from) / (wide * .8) + next() * .12, -.1, .7);
        const [foot, out, long] = clearest((i + next() * .5) / 12 * 6.283, a => [[Math.cos(a) * neck * .5, from, Math.sin(a) * neck * .5], unit([Math.cos(a), steep, Math.sin(a)]), wide * (.75 + i * .618 % 1 * .2)]);
        pieces.push({ shape: 'ruscus', surface: leaf, copies: place(foot, out, next() * 6, long, [0, 1, .85, 0]) });
      }
      tieAt([0, base + bound * .86, neck + .22 + grip], loops * roomy * .82, clamp(wide * .55, 2, 4), [0, 0, 1], [0, 1, 0], ribbon.width * .82);
      if (cascade) {
        // Every flower is wired into the handle, and leaves cover the back, so it holds together from any side.
        const own = random(design.seed * 17 + 5);
        pieces.push({ shape: join(blooms.map(({ at, up, r }) => {
          const back = add(at, up, -r * .7);
          const way = own() * 6.283;
          const foot: Vec = [Math.cos(way) * neck * .6, base + bound * .9, grip + Math.sin(way) * neck * .6];
          // Low flowers hang from stems that first rise over the top of the handle.
          const rise = Math.max(heart + ball_ * .12, back[1] - r);
          const bend: Vec = [back[0] * .4, Math.min(rise, heart + ball_ * .5), mix(grip, back[2], .45)];
          return rod(curve([foot, bend, back]), .075, 14, 6);
        })), surface: stemGreen, copies: still() });
        pieces.push({ shape: 'ruscus', surface: leaf, copies: blooms.flatMap(({ at, up, r }, i) => [0, 1, 2].flatMap(k => {
          const [x, y] = sides(up);
          const a = i * 2.4 + k * 2.094 + own() * .6;
          const way = add(times(x, Math.cos(a)), y, Math.sin(a));
          return place(add(add(at, up, -r * 1.8), way, -r * 1.1), unit(add(way, up, .04)), own() * 6, r * (2.3 + own() * .5), [0, 1, .8 + own() * .15, 0]);
        })) });
        // A slim stand, the way florists show a cascade.
        pieces.push({ shape: join([rod(t => [0, base * t + .1, 0], .16, 2, 12), ball([0, .02, 0], [2.6, .22, 2.6], 40, 4, 0, .5)]), surface: { ...gold, rough: .4 }, copies: here });
        bounds.push([0, .5, grip]);
      } else bounds.push([0, 0, 0]);
    }
  }

  /** How far toward the front the printed ribbon lies. */
  const bannerAt = design.letters ? .70 : .34;
  // ---- printed ribbon, from one side of the bouquet to the other with a small bow, the way florists lay it over the flowers
  if (design.banner) {
    const cloth = { ...clothSurface(['twine', 'organza'].includes(design.ribbon) ? 'satin' : design.ribbon, design.ribbonColor), solid: 1 };
    const high = clamp(furthest * .23, .8, 2.1);
    const [low, tilt] = [furthest * bannerAt, .10];
    const end = shaped ? boxWide * edge(1, .3) * .95 : furthest + outer * .25;
    const half = Math.sqrt(Math.max(1, end * end - low * low));
    const flatAt = (t: number) => spot(t * half, low + tilt * t * half);
    /** It is pulled tight, so it rests on the highest flowers and bridges the rest. */
    const lifts = Array.from({ length: 49 }, (_, i) => {
      const { at, up } = flatAt(i / 24 - 1);
      return Math.max(outer * .3, ...blooms.map(({ at: other, r }) => { const away = sub(other, at); const rise = dot(away, up); return Math.hypot(...add(away, up, -rise)) < r * .9 + high * .5 ? rise + r * .74 : -Infinity; }));
    });
    const held = lifts.map((_, i) => Math.max(...lifts.slice(Math.max(0, i - 5), i + 6)));
    const smooth = held.map((_, i) => { const near = held.slice(Math.max(0, i - 6), i + 7); return near.reduce((sum, value) => sum + value, 0) / near.length; });
    const along = (t: number) => {
      const { at, up } = flatAt(t);
      const next_ = spot(t * half, low + tilt * t * half + .05).at;
      const i = clamp((t + 1) * 24, 0, 47.999);
      const lift = mix(smooth[Math.floor(i)], smooth[Math.floor(i) + 1], i % 1) + .05;
      // Its ends slip down beside the outermost flowers.
      return { at: add(at, up, mix(lift, -outer * .9, ease(.86, 1.0, Math.abs(t)))), wide: unit(sub(next_, at)), up };
    };
    const words: [number, number] = [Math.min(half * 1.12, design.banner.length * high * .56), high * .74];
    const surface: Surface = { ...cloth, print: { size: [99, high / 2], words, ink: inkOn(cloth.color!, design.metal) } };
    pieces.push({ shape: made.sash(along, high, .26), copies: still(), print: { text: design.banner, wide: words[0], high: words[1], lines: 1, bold: .012 }, surface });
    const { at, up, wide: width } = along(-.58);
    tieAt(add(at, up, .06), high * 1.30, high * 1.7, up, times(width, -1), high * .60, -.12, Infinity, cloth);
  }

  // ---- extras
  const nearest = (wanted: Vec) => blooms.reduce((best, item) => dot(unit(sub(item.at, middle)), unit(wanted)) > dot(unit(sub(best.at, middle)), unit(wanted)) ? item : best);
  for (const extra of design.extras) {
    if (extra === 'pearls' || extra === 'gems') {
      // One in the middle of every flower. With both, they take turns.
      const both = design.extras.includes('pearls') && design.extras.includes('gems');
      const chosen = middles.filter((_, i) => !both || i % 2 === (extra === 'gems' ? 0 : 1));
      const pearl = extra === 'pearls';
      pieces.push({ shape: pearl ? made.pearl() : made.gem(), surface: pearl ? pearly : stone, copies: chosen.flatMap(({ at, up, r }) => place(at, up, next() * 6, clamp(r * .14, .08, .19))) });
    } else if (extra === 'butterflies') {
      const spots: Vec[] = [[-.62, .8, .55], [.45, 1, .15], [.72, .5, .75], [-.1, .6, 1], [-.35, 1, -.45], [.15, .9, .75], [-.9, .4, .1], [.9, .7, -.1], [-.35, .45, .95], [.4, .8, -.6], [-.8, .7, -.3], [.4, .42, 1]];
      const wing = clamp(1.1 + wide * .10, 1.3, 2.2) * (design.butterflies > 6 ? .85 : 1);
      const { lace, body } = made.butterfly();
      const copies = spots.slice(0, design.butterflies).flatMap((wanted, i) => { const { at, up, r } = nearest(wanted); return place(add(at, unit(add(up, [0, 0, .4])), r * .72), unit(add(up, [0, .2, .5])), [.5, -.45, .2, -.7, 1.1, -.2, .9, -1.1, .35, 2.2, -.9, .1][i] + (next() - .5) * .4, wing * (.88 + next() * .24)); });
      pieces.push({ shape: lace, surface: metal(design.metal), copies }, { shape: body, surface: pearly, copies });
    } else if (extra === 'lights') {
      // Tiny bulbs on a copper wire, tucked between the flowers.
      const bulbs = Array.from({ length: Math.round(clamp(count * .55, 9, 60)) }, () => { const { x, y } = nextGap(1.4); const { at, up } = spot(x * .9, y * .9); return { at: add(at, up, outer * (.46 + next() * .16)), up }; });
      const path: typeof bulbs = [bulbs[0]];
      const left = new Set(bulbs.slice(1));
      while (left.size) { const last = path[path.length - 1]; const near = [...left].reduce((a, b) => Math.hypot(...sub(b.at, last.at)) < Math.hypot(...sub(a.at, last.at)) ? b : a); left.delete(near); path.push(near); }
      pieces.push({ shape: join(path.slice(1).map((to, i) => { const from = path[i]; const sag = add(times(add(from.at, to.at), .5), unit(add(from.up, to.up)), -outer * .22); return rod(curve([from.at, sag, to.at]), .014, 8, 4); })), surface: { kind: 'plain', color: toLinear('#b8794a'), metal: true, rough: .45, shine: .8 }, copies: still() });
      const bulbsAt = (r: number) => path.flatMap(({ at, up }) => place(add(at, up, .05), up, 0, r));
      pieces.push({ shape: made.pearl(), surface: { kind: 'plain', color: [1, .86, .58], glow: 9, shadow: false }, copies: bulbsAt(.07) });
      for (const [r, halo] of [[.20, 1.1], [.52, .34]]) pieces.push({ shape: made.pearl(), surface: { kind: 'plain', color: [1, .74, .36], halo, shadow: false }, copies: bulbsAt(r) });
    } else if (extra === 'trim') {
      // Rows of stones set side by side, around the tie, the handle or the lid.
      const r = .075;
      const rows: { y: number; radius: (turn: number) => number }[] = [];
      if (type.base === 'box') for (const y of [boxHigh - .16, boxHigh - .33]) rows.push({ y, radius: turn => boxWide * edge(Math.sin(turn), Math.cos(turn)) + .02 });
      else if (vase) for (const y of [0, 1, 2]) rows.push({ y: glass * .84 + ribbon.width * .5 + .1 + y * .16, radius: () => mouth + .04 });
      else if (type.base === 'handle') { const bound = clamp(tie * .55, 2, 3.6); const base = type.id === 'cascade' ? perch - ball_ * .4 - bound : tie - bound * .55; if (type.id !== 'cascade' || !flat) for (const y of [0, 1, 2]) rows.push({ y: base + .10 + y * .16, radius: () => neck * 1.05 + .1 }); }
      // Just above the ribbon, where the paper starts to open, so the bow doesn’t cover it. It is pulled tight over the folds of the outermost sheet.
      else for (const row of [0, 1, 2]) { const up = ribbon.width * .36 + .14 + row * .165; rows.push({ y: tie + up, radius: () => neck + up * Math.tan(open) + (.67 * (.35 + up / Math.cos(open) / long) + .13) / Math.cos(open) }); }
      pieces.push({ shape: made.gem(), surface: stone, copies: rows.flatMap(({ y, radius }) => {
        const many = Math.max(12, Math.round(Array.from({ length: 36 }, (_, i) => radius(i / 36 * 6.283)).reduce((a, b) => a + b) / 36 * 6.283 / (r * 2.1)));
        return Array.from({ length: many }, (_, i) => { const a = i / many * 6.283; return place([Math.sin(a) * radius(a), y, Math.cos(a) * radius(a) + grip], [Math.sin(a), 0, Math.cos(a)], next() * 6, r); }).flat();
      }) });
    } else if (extra === 'foils') {
      const { sweet, cup } = made.foil();
      const size = .5;
      const many = Math.round(clamp(count / 7, 3, 12));
      const copies = Array.from({ length: many }, (_, i) => {
        // Around the front half, just inside the edge.
        const a = many > 1 ? mix(-.35, Math.PI + .35, i / (many - 1)) : Math.PI / 2;
        const far = (shaped ? boxWide * edge(Math.cos(a), Math.sin(a)) - outer * .9 : furthest) * (i % 2 ? .74 : .93);
        // The printed ribbon lies clear of them.
        if (design.banner && Math.abs(Math.sin(a) * far - furthest * bannerAt - Math.cos(a) * far * .1) < furthest * .12 + size) return [];
        const { at, up } = spot(Math.cos(a) * far, Math.sin(a) * far);
        return place(add(at, up, outer * .52), unit(add(up, [0, 0, .25])), next() * 6, size);
      }).flat();
      pieces.push({ shape: sweet, surface: { kind: 'plain', color: [.80, .52, .16], metal: true, rough: .38, shine: 1, grain: .5, scale: .28 }, copies }, { shape: cup, surface: { kind: 'plain', color: toLinear('#5a3820'), rough: .8, shine: .1 }, copies });
    } else if (extra === 'crown') {
      const radius = clamp(wide * .32, 1.2, 2.5);
      const { metal: wire, stones, big } = made.crown(radius);
      const { at } = nearest([0, 1, .25]);
      const up = unit([0, 1, .2]);
      // Behind the letters, when there are some.
      const spotAt: Vec = design.letters ? [0, top - radius * .42, -wide * .52] : [at[0] * .3, top - radius * .16, at[2] * .3 + wide * .06];
      const copy = place(spotAt, up, 0, 1);
      const set = (points: Vec[], size: number) => points.flatMap(p => place([0, 4, 8].map(k => copy[k] * p[0] + copy[k + 1] * p[1] + copy[k + 2] * p[2] + copy[k + 3]) as Vec, up, next() * 6, size * radius));
      pieces.push({ shape: wire, surface: metal(design.metal), copies: copy }, { shape: made.gem(), surface: stone, copies: [...set(stones, .034), ...set(big, .058)] });
      bounds.push(add(spotAt, up, radius * 1.2));
    } else if (extra === 'topper') {
      // Cut from thin metal, on one flat pick, standing just behind the middle of the flowers.
      const text = toppers.find(({ id }) => id === design.topper)!.name;
      const rows = text.length > 12 && text.includes(' ') ? 2 : 1;
      const long = rows > 1 ? .56 : .30;
      const across = clamp(2.6 + wide * .55, 3.2, 8);
      const size: [number, number] = [across, across * long];
      const crowned = design.extras.includes('crown');
      const middleAt: Vec = [0, top + size[1] * .5 + (crowned ? .5 : .3), -wide * (crowned ? .62 : .24)];
      // The letters have to stand out from pale paper, the way a mirror picks up the darker room.
      const shiny: Surface = { ...metal(design.metal), color: design.metal === 'silver' ? [.30, .32, .36] : [.58, .34, .09] };
      const face: Surface = { ...shiny, rough: .5, print: { size: [size[0] / 2, size[1] / 2], words: size, ink: [1, 1, 1], cut: true } };
      const layers = [0, -.02, -.04, -.06];
      const tilt = -.28;
      pieces.push({ shape: made.plate(...size, 0), surface: face, copies: layers.flatMap(z => [1, 0, 0, middleAt[0], 0, Math.cos(tilt), -Math.sin(tilt), middleAt[1], 0, Math.sin(tilt), Math.cos(tilt), middleAt[2] + z, 1, 1, 1, 0]), print: { text, wide: size[0], high: size[1], lines: rows, bold: .045 } });
      pieces.push({ shape: made.plate(.17, size[1] + 1.6, 0), surface: shiny, copies: [1, 0, 0, .02 * size[0], 0, Math.cos(tilt), -Math.sin(tilt), middleAt[1] - size[1] * .5 - .8 + size[1] * .22, 0, Math.sin(tilt), Math.cos(tilt), middleAt[2] - .05 + (size[1] * .5 + .8 - size[1] * .22) * .28, 1, 1, 1, 0] });
      bounds.push(add(middleAt, [size[0] * .48, size[1] * .46, 0]), add(middleAt, [-size[0] * .48, size[1] * .46, 0]));
    } else if (extra === 'chocolates') {
      const { box, trim, cups, dark, milk, drizzle } = made.chocolates();
      const size = clamp(wide * .16, .75, 1.15);
      // On the table in front, turned a little.
      const [turn, x, z] = [-.30, wide * .98, wide * .92];
      const copies = [Math.cos(turn) * size, 0, Math.sin(turn) * size, x, 0, size, 0, 0, -Math.sin(turn) * size, 0, Math.cos(turn) * size, z, 1, 1, 1, 0];
      pieces.push({ shape: box, surface: { kind: 'plain', color: tone('ivory'), rough: .6, shine: .25 }, copies }, { shape: trim, surface: gold, copies }, { shape: cups, surface: { kind: 'plain', color: toLinear('#6b4426'), rough: .8, shine: .1 }, copies },
        { shape: dark, surface: { kind: 'plain', color: toLinear('#3b2015'), rough: .35, shine: .8 }, copies }, { shape: milk, surface: { kind: 'plain', color: toLinear('#7d4b2a'), rough: .38, shine: .7 }, copies }, { shape: drizzle, surface: { kind: 'plain', color: toLinear('#f3e6d2'), rough: .5, shine: .4 }, copies });
      for (const [a, b] of [[-2.9, 0], [2.9, 1.4], [2.9, -1.4], [-2.9, 1.4]]) bounds.push([x + (a * Math.cos(turn) + b * Math.sin(turn)) * size, 0, z + (-a * Math.sin(turn) + b * Math.cos(turn)) * size]);
    } else if (extra === 'card') {
      const wideCard = clamp(wide * (paper ? .74 : .56), 2.1, 5.2);
      const size: [number, number] = [wideCard, wideCard * .66];
      let [middleAt, x, y, facing]: Vec[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
      // A crown or topper takes the middle, so the card moves to the right of it.
      const crowded = design.extras.includes('crown') || design.extras.includes('topper');
      if (paper) {
        // Clipped to the tall paper behind the flowers.
        const lean = open * .82;
        const along = (top - tie) / Math.cos(open) * 1.02;
        facing = [0, Math.sin(lean), Math.cos(lean)];
        y = [0, Math.cos(lean), -Math.sin(lean)];
        middleAt = [0, tie + along * Math.cos(open), -(neck + along * Math.sin(open)) + .55];
        if (crowded) {
          const swing = -.95;
          const turned = ([a, b, c]: Vec): Vec => [a * Math.cos(swing) + c * Math.sin(swing), b, -a * Math.sin(swing) + c * Math.cos(swing)];
          [middleAt, x, y, facing] = [middleAt, x, y, facing].map(turned) as [Vec, Vec, Vec, Vec];
        }
      } else {
        // On a pick, standing over the flowers and leaning back a little.
        facing = unit([-.08, .45, 1]);
        middleAt = [wide * (crowded ? .80 : .34), top + size[1] * (crowded ? .22 : .42), -wide * .22];
        x = unit(cross([.12, 1, 0], facing));
        y = cross(facing, x);
      }
      const spotFor = (z: number) => [x[0], y[0], facing[0], middleAt[0] + facing[0] * z, x[1], y[1], facing[1], middleAt[1] + facing[1] * z, x[2], y[2], facing[2], middleAt[2] + facing[2] * z];
      const words: [number, number] = [size[0] * .80, size[1] * .66];
      pieces.push({ shape: made.plate(...size), surface: { ...cardSurface, print: { size: [size[0] / 2, size[1] / 2], words, ink: toLinear(design.metal === 'gold' ? '#8a5f2b' : '#55525a') } }, copies: [...spotFor(0), 1, 1, 1, 0],
        print: design.note ? { text: design.note, wide: words[0], high: words[1], lines: design.note.length > 60 ? 9 : 4 } : undefined });
      if (paper) {
        const held = spotFor(.02);
        const top_ = size[1] / 2 + .1;
        pieces.push({ shape: made.clip(), surface: metal(design.metal), copies: [...held.map((value, i) => i % 4 === 3 ? value + y[(i - 3) / 4] * top_ : value * 1.15), 1, 1, 1, 0] });
        bounds.push(add(middleAt, y, size[1] * .6));
      } else {
        pieces.push({ shape: rod(t => add(middleAt, [0, -1, -.35], t * size[0]), .04, 2, 6), surface: metal(design.metal), copies: still() });
        for (const side of [-.5, .5]) bounds.push(add(add(middleAt, x, side * size[0]), y, size[1] / 2));
      }
    }
  }
  if (design.letters) {
    // Baby's breath set over the flowers, a little toward the front so it reads from both sides.
    const letters = [...design.letters].length;
    const { width } = spell(design.letters, 1);
    const tall = Math.min(furthest * (design.banner ? .78 : design.boxShape === 'heart' ? .85 : 1.05), furthest * (type.base === 'box' ? 1.36 : 1.52) / width);
    const puff = tall * .098;
    const down = design.banner ? 0 : Math.min(furthest * (type.base === 'box' ? .06 : letters > 1 ? .30 : .14), furthest * .95 - tall / 2);
    pieces.push({ shape: 'puff', surface: leaf, copies: spell(design.letters, .098).points.flatMap(({ x, y }) => {
      const { at, up } = spot(x * tall, y * tall + down);
      const near = Math.max(...blooms.map(({ at: other, r }) => Math.hypot(...sub(other, at)) < r * 1.1 ? dot(sub(other, at), up) + r * .52 : -Infinity));
      return place(add(at, up, Math.max(near, outer * .2) - puff * .25), up, next() * 6, puff * (1.05 + next() * .2), [0, 1, 1.12, 0]);
    }) });
  }

  let low: Vec = [Infinity, Infinity, Infinity];
  let far: Vec = [-Infinity, -Infinity, -Infinity];
  for (const point of bounds) { low = low.map((value, i) => Math.min(value, point[i])) as Vec; far = far.map((value, i) => Math.max(value, point[i])) as Vec; }
  const center = times(add(low, far), .5);
  const reach = Math.max(...bounds.map(point => Math.hypot(...sub(point, center)))) * 1.06;
  pieces.unshift({ shape: made.backdrop(Math.max(reach, 1)), surface: { kind: 'plain', color: toLinear('#d9d0c8'), shadow: false, backdrop: true }, copies: still() });
  if (view === 'free') { const half = Math.max(reach, 1) * 4; pieces.push({ shape: sheet(1, 1, (u, v) => ({ at: [(u * 2 - 1) * half, 0, (v * 2 - 1) * half], uv: [0, 9] })), surface: { kind: 'plain', color: toLinear('#d9d0c8'), shadow: false, floor: half }, copies: still() }); }
  return { pieces, blooms, reach, center, bounds, within, crowd, light, view, type: type.id };
}

const angles: Partial<Record<Design['type'], number>> = { arm: 38, boutonniere: 48, corsage: 30, cascade: 10, box: 27 };
/** Points the camera and steps back until everything fits. `room` is the share of the picture kept free on each side. */
export function aim({ bounds, center, reach, view, type }: Bouquet, aspect: number, room: { top: number; bottom: number; side: number }): Camera {
  const lift = (view === 'top' ? 90 : angles[type] ?? 24) * Math.PI / 180;
  const back: Vec = [0, Math.sin(lift), Math.cos(lift)];
  const up: Vec = view === 'top' ? [0, 0, -1] : [0, 1, 0];
  const right = unit(cross(up, back));
  const above = cross(back, right);
  // A long lens, so nothing looks stretched.
  const distance = reach * 6.5;
  let [left, far, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const point of bounds) {
    const from = sub(point, center);
    const depth = distance - dot(from, back);
    const [x, y] = [dot(from, right) / depth, dot(from, above) / depth];
    left = Math.min(left, x); far = Math.max(far, x); low = Math.min(low, y); high = Math.max(high, y);
  }
  // Turned slightly off center when one side reaches further.
  const height = Math.max((high - low) / 2 / (1 - (room.top + room.bottom)), (far - left) / 2 / aspect / (1 - 2 * room.side));
  const to = add(add(center, right, (left + far) / 2 * distance), above, ((low + high) / 2 + (room.top - room.bottom) * height) * distance);
  return { from: add(to, back, distance), to, up, height, blur: reach * .012 };
}

/** A camera to walk around with. The bouquet keeps one size however it is turned, and always fits before zooming in. */
export function orbit({ bounds, center, reach }: Bouquet, aspect: number, room: { top: number; bottom: number; side: number }) {
  const distance = reach * 6.5;
  // The furthest anything gets from the middle as it turns: across, and up or down at each height the camera can take.
  let [wide, tall] = [0, 0];
  for (const point of bounds) {
    const [x, y, z] = sub(point, center);
    const out = Math.hypot(x, z);
    wide = Math.max(wide, out);
    for (const lift of [.06, .4, .8, 1.2, 1.5]) tall = Math.max(tall, Math.abs(y) * Math.cos(lift) + out * Math.sin(lift));
  }
  const height = Math.max(tall / (1 - (room.top + room.bottom)), wide / aspect / (1 - 2 * room.side)) / (distance - wide * .5);
  return ({ turn, lift, zoom, x, y }: Orbit): Camera => {
    const back: Vec = [Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)];
    const right: Vec = [Math.cos(turn), 0, -Math.sin(turn)];
    const above = cross(back, right);
    const to = add(add(center, right, x * height * aspect * distance), above, (y + (room.top - room.bottom) / zoom) * height * distance);
    return { from: add(to, back, distance), to, up: [0, 1, 0], height: height / zoom, blur: reach * .012 / zoom, turn };
  };
}

/** The flower under a point of the picture, from -1 to 1 across and up. */
export function pick({ blooms }: Bouquet, camera: Camera, x: number, y: number, aspect: number) {
  const back = unit(sub(camera.from, camera.to));
  const right = unit(cross(camera.up, back));
  const above = cross(back, right);
  let best: Bloom | undefined;
  let nearest = Infinity;
  for (const bloom of blooms) {
    const from = sub(bloom.at, camera.from);
    const depth = -dot(from, back);
    const across = dot(from, right) / depth / camera.height / aspect - x;
    const up = dot(from, above) / depth / camera.height - y;
    if (Math.hypot(across * aspect, up) < bloom.r / depth / camera.height && depth < nearest) [best, nearest] = [bloom, depth];
  }
  return best;
}
