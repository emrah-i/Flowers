import { flowerOf, typeOf, type BasketShapeId, type BoxShapeId, type Design } from '../shared/design';
import { random } from './random';

/** One bloom's place, in inches from the middle of the bouquet. */
export type Place = { part: number; x: number; y: number; r: number };
const turn = 2.399963; // The golden angle spreads points evenly over a circle.

/** How far a flower stands clear of a tall handle, next to its own radius. */
const handleRoom = .84;

type Spot = { x: number; y: number };
/** The smallest heart, as a size, that reaches a point. */
function heartSize(x: number, y: number) {
  let [low, high] = [0, 4];
  for (let i = 0; i < 18; i++) {
    const size = (low + high) / 2;
    const [u, v] = [x / size, y / size];
    if ((u * u + v * v - 1) ** 3 <= u * u * v ** 3) high = size; else low = size;
  }
  return high;
}
export type Outline = BoxShapeId | BasketShapeId;
/** The outline a box or basket gives its flowers. */
export const outlineOf = (design: Design): Outline => design.boxShape === 'bag' ? 'rectangle' : typeOf(design).base !== 'basket' ? design.boxShape : design.basketShape === 'tall' ? 'round' : design.basketShape;
/** How far a box or basket reaches in a direction. Every shape holds as many flowers as a circle one unit wide on each side. */
export function edgeOf(shape: Outline, x: number, y: number) {
  const long = Math.hypot(x, y) || 1;
  const [u, v] = [Math.abs(x) / long, y / long];
  if (shape === 'heart') return .9264 / heartSize(u, -v);
  if (shape === 'oval') return 1 / Math.hypot(u / 1.2, v / .8333);
  if (shape === 'rectangle') return 1 / ((u / 1.08) ** 6 + Math.abs(v / .775) ** 6) ** (1 / 6);
  if (shape === 'long') return 1 / ((u / 1.5) ** 20 + Math.abs(v / .54) ** 20) ** (1 / 20);
  return shape === 'square' ? .9 / (u ** 9 + Math.abs(v) ** 9) ** (1 / 9) : 1;
}
/** The outline of a heart made of flowers. Its dip is deeper and its point longer than a heart-shaped box's, because each flower blurs the line. */
function heartEdge(x: number, y: number) {
  const up = Math.abs(Math.atan2(x, -y));
  return edgeOf('heart', x, y) * (1 - .34 * Math.exp(-((up / .42) ** 2)) + .16 * Math.exp(-(((Math.PI - up) / .45) ** 2)));
}
/** Decides which flower goes in which spot. Spots run from the middle outward. */
function assign(design: Design, spots: readonly Spot[], next: () => number) {
  const counts = design.parts.map(part => part.stems);
  const result = new Array<number>(spots.length).fill(-1);
  const order = spots.map((_, index) => index);
  const inOrder = (sorted: number[]) => {
    let from = 0;
    counts.forEach((count, part) => { for (const index of sorted.slice(from, from += count)) result[index] = part; });
    return result;
  };
  if (counts.length === 1) return result.fill(0);
  if (design.pattern === 'rings') return inOrder(order);
  if (design.pattern === 'fade') return inOrder(order.sort((a, b) => spots[a].y + spots[a].x * .25 - spots[b].y - spots[b].x * .25));
  if (design.pattern === 'heart') {
    const far = spots.map(({ x, y }) => Math.hypot(x, y) / heartEdge(x, y));
    const sorted = order.sort((a, b) => far[a] - far[b]);
    sorted.forEach((spot, rank) => { result[spot] = rank < counts[1] ? 1 : rank < counts[1] + counts[0] ? 0 : 2; });
    return result;
  }
  if (design.pattern === 'grouped') {
    const start = next() * Math.PI * 2;
    // Smaller groups claim their corner first, and the main flower fills the rest.
    counts.map((_, part) => part).slice(1).forEach((part, index) => {
      const angle = start + index * Math.PI * 1.1;
      const center = { x: Math.cos(angle) * .62, y: Math.sin(angle) * .62 };
      order.filter(spot => result[spot] < 0).sort((a, b) => Math.hypot(spots[a].x - center.x, spots[a].y - center.y) - Math.hypot(spots[b].x - center.x, spots[b].y - center.y))
        .slice(0, counts[part]).forEach(spot => { result[spot] = part; });
    });
    return result.map(part => part < 0 ? 0 : part);
  }
  // Mixed: keep each flower as far as possible from the others of its kind.
  const byCount = counts.map((_, part) => part).sort((a, b) => counts[a] - counts[b]);
  for (const part of byCount.slice(0, -1)) {
    const taken: Spot[] = [];
    for (let i = 0; i < counts[part]; i++) {
      let best = -1;
      let bestScore = -Infinity;
      for (const spot of order) {
        if (result[spot] >= 0) continue;
        const { x, y } = spots[spot];
        const nearest = Math.min(...taken.map(other => Math.hypot(x - other.x, y - other.y)), 1.2);
        const score = nearest - Math.hypot(x, y) * .16 + next() * .14;
        if (score > bestScore) { bestScore = score; best = spot; }
      }
      result[best] = part;
      taken.push(spots[best]);
    }
  }
  return result.map(part => part < 0 ? byCount[byCount.length - 1] : part);
}

type Bloom = { x: number; y: number; r: number };
/** Lets blooms push each other apart while a steady pull keeps them together, like stems in a hand. */
function gather(blooms: Bloom[], gap: number, pullX: number, pullY: number, rounds: number, trailing?: ReadonlySet<number>) {
  for (let round = 0; round < rounds; round++) {
    blooms.forEach((bloom, i) => {
      if (trailing?.has(i)) { bloom.x *= .985; return; }
      bloom.x *= 1 - pullX;
      bloom.y *= 1 - pullY;
    });
    for (let i = 0; i < blooms.length; i++) for (let j = i + 1; j < blooms.length; j++) {
      const [a, b] = [blooms[i], blooms[j]];
      const dx = b.x - a.x || .01;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      const wanted = (a.r + b.r) * gap;
      if (distance >= wanted) continue;
      const push = (wanted - distance) / distance * .5;
      a.x -= dx * push; a.y -= dy * push;
      b.x += dx * push; b.y += dy * push;
    }
  }
}

/** Even rows, mirrored left and right, so a heart comes out straight. They fill the shape from its middle. */
function rows(count: number, shape: BoxShapeId) {
  const step = Math.sqrt(Math.PI / count / .92);
  const all: Spot[] = [];
  for (let row = -14; row <= 14; row++) for (let column = -14; column <= 14; column++) {
    all.push({ x: (column + (row % 2 ? .5 : 0)) * step, y: row * step * .866 });
  }
  const far = new Map(all.map(spot => [spot, Math.round(Math.hypot(spot.x, spot.y) / edgeOf(shape, spot.x, spot.y) * 1e6)]));
  return all.sort((a, b) => far.get(a)! - far.get(b)! || a.y - b.y || a.x - b.x).slice(0, count);
}

/** Works out where every bloom sits. */
export function arrange(design: Design): Place[] {
  const next = random(design.seed * 31 + 7);
  const type = typeOf(design).id;
  const count = design.parts.reduce((sum, part) => sum + part.stems, 0);
  const start = next() * Math.PI * 2;
  /** A flower bag holds its flowers the way a basket with a tall handle does. */
  const bag = design.boxShape === 'bag';
  const shaped = design.boxShape !== 'round' && !bag;
  const heart = design.pattern === 'heart' || shaped;
  const spots = heart ? rows(count, design.boxShape) : Array.from({ length: count }, (_, i) => {
    const r = Math.sqrt((i + .5) / count);
    return { x: Math.cos(start + i * turn) * r, y: Math.sin(start + i * turn) * r };
  });
  const parts = assign(design, spots, next);
  const area = design.parts.reduce((sum, part) => sum + part.stems * (flowerOf(part).width / 2) ** 2, 0);
  const radius = Math.sqrt(area) * .95;
  const loose = heart ? .02 : type === 'garden' ? .3 : type === 'arm' ? .25 : .08;
  const blooms = spots.map((spot, i): Place => ({
    part: parts[i], r: flowerOf(design.parts[parts[i]]).width / 2 * (heart ? 1 : .95 + next() * .1),
    x: (spot.x + (next() - .5) * loose) * radius, y: (spot.y + (next() - .5) * loose) * radius,
  }));

  /** How big the heart is, so that its flowers fill it. Domes are packed closer than boxes. */
  const inside = design.pattern === 'heart' ? radius * (shaped ? .92 : .90) * Math.sqrt(design.parts[1].stems * (flowerOf(design.parts[1]).width / 2) ** 2 / area) : 0;
  /** Keeps the heart's flowers inside its outline and the others outside, while they all push each other apart. */
  const outline = (bloom: Place) => {
    if (!inside) return;
    const far = (Math.hypot(bloom.x, bloom.y) || .01) / heartEdge(bloom.x, bloom.y);
    const move = bloom.part === 1 ? Math.min(1, Math.max(.01, inside - bloom.r * .55) / far) : Math.max(1, (inside + bloom.r * .55) / far);
    bloom.x *= move; bloom.y *= move;
  };

  if (type === 'arm') {
    for (const bloom of blooms) { bloom.x *= .74; bloom.y *= 1.35; }
    gather(blooms, .84, .05, .004, 90);
  } else if (type === 'corsage') {
    for (const bloom of blooms) { bloom.x *= 1.3; bloom.y *= .5; }
    gather(blooms, .68, .03, .07, 90);
  } else if (type === 'cascade') {
    // The lowest third leaves the dome and narrows to a point.
    const trailing = new Set<number>();
    const tail = blooms.map((_, i) => i).sort((a, b) => blooms[b].y - blooms[a].y).slice(0, Math.round(count * .42));
    tail.reverse().forEach((index, i) => {
      const t = (i + .5) / tail.length;
      trailing.add(index);
      blooms[index].y = radius * (.52 + t ** 1.1 * 1.2);
      blooms[index].x = [-1, .15, 1, -.4, .6][i % 5] * radius * .74 * (1 - t) ** .7;
    });
    blooms.forEach((bloom, i) => { if (!trailing.has(i)) bloom.x *= 1.3; });
    gather(blooms, .8, .016, .03, 110, trailing);
  } else if (design.boxShape === 'long') {
    // Straight sides and ends, with the flowers right up against them.
    for (let round = 0; round < 170; round++) {
      gather(blooms, round < 120 ? 1.12 : .96, 0, 0, 1);
      for (const bloom of blooms) {
        const [x, y] = [1.5 * radius * .86 - bloom.r * .5, .54 * radius * .86 - bloom.r * .42];
        outline(bloom);
        bloom.x = Math.max(-x, Math.min(x, bloom.x)); bloom.y = Math.max(-y, Math.min(y, bloom.y));
      }
    }
  } else if (shaped) {
    // They spread until they fill every corner of the box, and its sides hold them in.
    const middle = blooms.reduce((sum, { r }) => sum + r, 0) / count;
    const limit = radius * .90 - middle * .40;
    const rounds = 170;
    for (let round = 0; round < rounds; round++) {
      // First they claim more room than they need, which evens out the space between them.
      gather(blooms, round < rounds * .7 ? 1.14 : .98, 0, 0, 1);
      for (const bloom of blooms) {
        outline(bloom);
        const far = Math.hypot(bloom.x, bloom.y) / edgeOf(design.boxShape, bloom.x, bloom.y) / (limit - (bloom.r - middle) * .8);
        if (far > 1) { bloom.x /= far; bloom.y /= far; }
      }
    }
  } else if ((type === 'basket' || bag) && (outlineOf(design) !== 'round' || design.handle === 'tall')) {
    // A long basket holds them in its own shape, and they part where a tall handle comes up.
    const outline = outlineOf(design);
    const middle = blooms.reduce((sum, { r }) => sum + r, 0) / count;
    const limit = radius * .88 - middle * .42;
    for (const bloom of blooms) { const reach = edgeOf(outline, bloom.x, bloom.y); bloom.x *= reach; bloom.y *= reach; }
    for (let round = 0; round < 190; round++) {
      gather(blooms, round < 130 ? 1.10 : .94, 0, 0, 1);
      for (const bloom of blooms) {
        const far = Math.hypot(bloom.x, bloom.y) / edgeOf(outline, bloom.x, bloom.y) / (limit - (bloom.r - middle) * .6);
        if (far > 1) { bloom.x /= far; bloom.y /= far; }
        if (design.handle !== 'tall' && !bag) continue;
        const clear = (bloom.r * handleRoom + .14) * Math.min(1, Math.max(0, (Math.abs(bloom.x) / (limit * edgeOf(outline, 1, 0)) - .5) * 5));
        if (Math.abs(bloom.y) < clear) bloom.y += (clear - Math.abs(bloom.y)) * (bloom.y < 0 ? -1 : 1) * .7;
      }
    }
  } else if (heart) {
    for (let round = 0; round < 60; round++) { gather(blooms, .84, .02, .02, 1); blooms.forEach(outline); }
    gather(blooms, .84, .01, .01, 6);
  } else gather(blooms, type === 'garden' ? .84 : .76, .035, .035, 170);
  return blooms;
}
