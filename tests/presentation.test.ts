import { expect, it } from 'vitest';
import { compose, type Piece } from '../src/designer/scene/bouquet';
import { girth } from '../src/designer/scene/girth';
import { balance, boxFinishes, boxShapes, encode, firstDesign, frills, settle, total, vaseFinishes, vaseShapes, withType, wrapShapes, type Design } from '../src/shared/design';

const vase = settle({ ...withType({ ...firstDesign, ribbon: 'raffia' }, 'vase'), vaseShape: 'bowl', vaseFinish: 'gold' });
/** Builds it, with every number a real one and nothing lost far away. */
function finite(design: Design, view: 'side' | 'top') {
  const bouquet = compose(design, view);
  expect(bouquet.blooms).toHaveLength(total(design.parts));
  const lists = [...bouquet.bounds, ...bouquet.pieces.flatMap(({ shape, copies }) => typeof shape === 'string' ? [copies] : [copies, shape.position])];
  expect(lists.every(list => list.every(Number.isFinite)), `${encode(design)} ${view}`).toBe(true);
  expect(bouquet.reach).toBeLessThan(40);
}

it('builds every fold, frill, vase and box', () => {
  for (const { id: frill } of frills) for (const { id: wrapShape } of wrapShapes) for (const [type, size] of [['wrapped', 0], ['wrapped', 3], ['grand', 5]] as const)
    finite(settle({ ...balance({ ...withType(firstDesign, type), size }), wrapShape, frill, tie: 'double', extras: ['trim', 'card'] }), 'side');
  for (const { id: wrapShape } of wrapShapes) for (const size of [0, 1, 2]) finite(settle(balance({ ...withType(firstDesign, 'single'), size, wrapShape })), size ? 'side' : 'top');
  for (const { id: vaseShape } of vaseShapes) for (const { id: vaseFinish } of vaseFinishes) for (const size of [0, 3]) finite(settle(balance({ ...vase, vaseShape, vaseFinish, size, extras: ['trim', 'crown', 'card'] })), 'side');
  for (const { id: boxShape } of boxShapes) for (const { id: boxFinish } of boxFinishes) for (const size of [0, 2]) finite(settle(balance({ ...withType(firstDesign, 'box'), letters: 'A', banner: 'Ayşe', boxShape, boxFinish, size, extras: ['trim', 'topper', 'card'] })), 'side');
}, 60_000);

/** Every point of some pieces where they really stand, as direction, height and distance from the middle. */
function points(pieces: readonly Piece[], part: Piece['part']) {
  const out: { x: number; y: number; z: number; turn: number; far: number }[] = [];
  for (const { shape, copies, part: is } of pieces) if (is === part && typeof shape !== 'string') for (let c = 0; c < copies.length; c += 16) for (let i = 0; i < shape.position.length; i += 3) {
    const [x, y, z] = [0, 4, 8].map(row => copies[c + row] * shape.position[i] + copies[c + row + 1] * shape.position[i + 1] + copies[c + row + 2] * shape.position[i + 2] + copies[c + row + 3]);
    out.push({ x, y, z, turn: Math.atan2(x, z), far: Math.hypot(x, z) });
  }
  return out;
}
const shapesOf = (pieces: readonly Piece[], ...parts: Piece['part'][]) => pieces.flatMap(({ shape, part }) => parts.includes(part) && typeof shape !== 'string' ? [shape] : []);
const wraps = wrapShapes.flatMap(({ id: wrapShape }) => frills.map(({ id: frill }) => [wrapShape, frill] as const));

it.each(wraps)('ties the ribbon around the outside of a %s wrap with frill %s', (wrapShape, frill) => {
  for (const [size, tie, ribbonSize] of [[0, 'bow', 'classic'], [1, 'double', 'wide'], [2, 'tails', 'grand'], [3, 'knot', 'slim']] as const) {
    const design = settle({ ...balance({ ...withType(firstDesign, 'wrapped'), size }), wrapShape, frill, tie, ribbonSize, seed: size + 4, extras: ['trim'] });
    const { pieces } = compose(design, 'free');
    const about = `${encode(design)} ${wrapShape} ${frill} ${size}`;
    const ribbon = points(pieces, 'ribbon');
    const heights = ribbon.map(({ y }) => y);
    const paper = girth(shapesOf(pieces, 'paper', 'skirt'), 0, Math.max(...heights) + 2);
    // All the way around, not only in front, and pulled snug.
    const gaps = ribbon.map(({ y, turn, far }) => far - paper.around(y, turn));
    expect(gaps.filter(gap => gap < -.05).length / gaps.length, `${about}: ribbon inside the paper`).toBeLessThan(.03);
    expect(gaps.sort((a, b) => a - b)[gaps.length >> 1], `${about}: ribbon standing away from the paper`).toBeLessThan(.3);
    for (let i = 0; i < 12; i++) expect(ribbon.some(({ turn }) => Math.abs(Math.atan2(Math.sin(turn - i * .5236), Math.cos(turn - i * .5236))) < .27), `${about}: ribbon missing on one side`).toBe(true);
    const bow = points(pieces, 'bow');
    if (tie !== 'knot') expect(bow.filter(({ x, y, z }) => z > 0 && z < paper.front(x, y) - .1).length / bow.length, `${about}: bow inside the paper`).toBeLessThan(.03);
    // The rhinestones follow the ribbon.
    const stones = points(pieces, 'trim').map(({ y }) => y);
    expect(Math.min(...stones), about).toBeGreaterThan(Math.min(...heights));
    expect(Math.max(...stones), about).toBeLessThan(Math.max(...heights) + 1.2);
  }
}, 60_000);

it('lets nothing sink into the table', () => {
  for (const type of ['wrapped', 'grand', 'single', 'box', 'basket', 'vase', 'round', 'garden', 'cascade'] as const) for (const tie of ['tails', 'double'] as const) {
    const { pieces } = compose(settle({ ...balance({ ...withType(firstDesign, type), size: 1 }), tie, ribbonSize: 'grand', extras: ['trim'] }), 'free');
    for (const part of ['ribbon', 'bow', 'trim', 'paper', 'skirt'] as const) for (const { y } of points(pieces, part)) expect(y, `${type} ${tie} ${part}`).toBeGreaterThan(-.08);
  }
}, 60_000);

it('stands a cascade on its own stems, with its flowers clear of the table', () => {
  for (const size of [0, 1, 2]) for (const green of ['none', 'eucalyptus'] as const) {
    const { pieces, blooms } = compose(settle({ ...balance({ ...withType(firstDesign, 'cascade'), size }), green }), 'free');
    const feet = Math.min(...points(pieces, 'stems').map(({ y }) => y));
    expect(feet).toBeGreaterThan(-.1);
    expect(feet).toBeLessThan(.3);
    for (const { at, r } of blooms) expect(at[1] - r).toBeGreaterThan(.3);
  }
});

it('finds the inside of finished paper, and leaves open air open', () => {
  const { pieces, hollow: found } = compose(settle({ ...balance({ ...withType(firstDesign, 'wrapped'), size: 1 }), wrapShape: 'smooth' }), 'free');
  const { data, turns, rows } = found!;
  const middle = data.slice(turns * (rows >> 1), turns * ((rows >> 1) + 1));
  expect(middle.every(far => far > 1 && far < 12)).toBe(true);
  expect(data.slice(0, turns).every(far => far < Math.max(...middle))).toBe(true);
  expect(Math.max(...data)).toBe(1000);
  // Boxes and vases have no paper to keep petals in.
  expect(compose(settle(withType(firstDesign, 'box')), 'free').hollow).toBeUndefined();
  expect(shapesOf(pieces, 'lining')).toHaveLength(1);
});
