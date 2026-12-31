/** Sets up each small picture for the menus. Runs in the browser that thumbnails.mjs opens. */
import menu from '../../src/content/bouquets.json';
import { alongside, applyLook, balance, basketShapes, boxFinishes, boxShapes, cords, encode, extras, fillers, firstDesign, flowers, frills, greens, handles, lookFits, looks, papers, plain, ribbons, ribbonSizes, settle, ties, types, vaseFinishes, vaseShapes, weaves, withType, wrapShapes, type ColorId, type Design, type FlowerId, type TypeId } from '../../src/shared/design';
import { colorIds, toLinear } from '../../src/designer/scene/assets';
import { cardSurface, clothSurface, compose, kinds, leaf, metal, pearly, petal, stiffness, stone, type Bouquet, type Piece } from '../../src/designer/scene/bouquet';
import { add, cross, unit, type Vec } from '../../src/designer/scene/math';
import { place, sheet, still } from '../../src/designer/scene/shapes';
import { gather, Studio, type Ready } from '../../src/designer/scene/studio';
import * as made from '../../src/designer/scene/wrap';

const gold = metal('gold');
type Shot = [name: string, bouquet: Bouquet, width: number, height: number];
const around = (at: Vec, r: number): Vec[] => [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map(step => add(at, step as Vec));
/** One thing by itself, with no table under it. */
const alone = (pieces: Piece[], bounds: Vec[], reach: number): Bouquet => ({ pieces, bounds, reach, center: [0, 0, 0], blooms: [], light: false, view: 'side', type: 'posy' });
/** Frames exactly what is there, corner to corner. */
function fit({ bouquet, meshes }: Ready) {
  const bounds: Vec[] = [];
  for (const { shape, copies } of bouquet.pieces) {
    const { position } = typeof shape === 'string' ? meshes.get(shape)!.full : shape;
    for (let copy = 0; copy < copies.length; copy += 16) for (let i = 0; i < position.length; i += 3 * 7) {
      bounds.push([0, 4, 8].map(row => copies[copy + row] * position[i] + copies[copy + row + 1] * position[i + 1] + copies[copy + row + 2] * position[i + 2] + copies[copy + row + 3]) as Vec);
    }
  }
  bouquet.bounds = bounds;
}
const withoutTable = (bouquet: Bouquet): Bouquet => ({ ...bouquet, pieces: bouquet.pieces.slice(1) });

function bloom(flower: FlowerId, color: ColorId): Bouquet {
  const upright = ['tulip', 'calla'].includes(flower);
  const up = unit(upright ? [.12, 1, .3] : [.1, .8, .8] as Vec);
  const tone: [number, number, number, number] = [colorIds.indexOf(color), 1, 1, 0];
  const [[mesh, , size]] = kinds[flower];
  if (flower !== 'spray-rose') return alone([{ shape: mesh, surface: petal, copies: place([0, 0, 0], up, flower === 'tulip' ? 1.7 : 1.1, size, tone) }], around([0, upright ? .1 : 0, 0], upright ? .86 : .92), 1.4);
  const spots: Vec[] = [[-.45, -.1, .1], [.45, -.2, .15], [.02, .42, 0]];
  return alone([
    { shape: 'rose', surface: petal, copies: spots.flatMap((at, i) => place(at, unit(add(up, at, .5)), i * 2, .52, tone)) },
    { shape: 'ruscus', surface: leaf, copies: [[-1, .1, .1], [1, .15, .1], [.3, -1, .4]].flatMap((way, i) => place([0, -.2, -.3], unit(way as Vec), i, .95, [0, 1, 1, 0])) },
  ], around([0, 0, 0], .92), 1.4);
}
const sprig = (id: Exclude<typeof greens[number]['id'] | typeof fillers[number]['id'], 'none'>) => alone(
  [{ shape: id, surface: leaf, copies: place([-.12, -.5, 0], unit([.22, 1, .2]), .6, 1, [0, 1, 1, 0]) }], [[-.3, -.46, 0], [.3, -.46, 0], [-.3, .5, .1], [.35, .5, .1]], 1);

function bow(ribbon: Design['ribbon']): Bouquet {
  const twine = cords.includes(ribbon);
  const cloth = clothSurface(ribbon, ribbon === 'lace' ? 'white' : 'rose');
  const stiff = stiffness[ribbon];
  return alone([{ shape: made.bow(2, { width: .8, twine, strands: ribbon === 'raffia' ? 7 : undefined, stiff }, 9, 1.9), surface: cloth, copies: still() }], [[-1.9, 0, 0], [1.9, 0, 0], [0, 1, 0], [0, -1.9, 0]], 3);
}
/** Close to the tie of a wrapped bouquet. */
function tied(tie: Design['tie'], ribbonSize: Design['ribbonSize'] = 'classic', whole = false): Bouquet {
  const bouquet = compose(settle({ ...applyLook(firstDesign, 0), type: 'wrapped', size: 1, tie, ribbonSize, paper: 'matte', paperColor: 'ivory', liner: 'ivory', ribbon: 'satin', ribbonColor: 'merlot', extras: [], seed: 4 }));
  const half = whole ? 3.9 : 2.7;
  return { ...withoutTable(bouquet), bounds: [[-half, 5.2 - half * 1.8, 1], [half, 5.2 - half * 1.8, 1], [-half, 5.2, 1], [half, 5.2, 1]] };
}
/** The middle of a rose, where a pin goes in. */
const pin = unit([.05, .62, .74]).map(value => value * .46) as Vec;
function extra(id: Design['extras'][number]): Bouquet {
  if (id === 'foils') {
    const { sweet, cup } = made.foil();
    const copies = [[-.75, 0, .5], [.75, 0, .5], [0, 0, -.6]].flatMap((at, i) => place(at as Vec, [0, 1, 0], i * 2, .8));
    return alone([{ shape: sweet, surface: { kind: 'plain', color: [.80, .52, .16], metal: true, rough: .38, shine: 1, grain: .5, scale: .28 }, copies }, { shape: cup, surface: { kind: 'plain', color: toLinear('#5a3820'), rough: .8, shine: .1 }, copies }], [], 2.4);
  }
  if (id === 'lights' || id === 'trim') {
    const type = id === 'lights' ? 'box' : 'wrapped';
    const bouquet = compose(settle(balance({ ...applyLook(firstDesign, 1), parts: [{ flower: 'rose', color: id === 'lights' ? 'burgundy' : 'red', stems: 1 }], type, size: type === 'box' ? 0 : 1, paper: 'matte', paperColor: type === 'box' ? 'black' : 'ivory', liner: 'ivory', ribbonColor: 'red', green: 'none', filler: 'none', extras: [id], seed: 4 })), 'side');
    return id === 'lights' ? { ...withoutTable(bouquet), bounds: bouquet.blooms.flatMap(({ at, r }) => around(at, r * .4)) } : { ...withoutTable(bouquet), bounds: [[-1.7, 1.5, 1], [1.7, 1.5, 1], [-1.7, 4.7, 1], [1.7, 4.7, 1]] };
  }
  if (id === 'butterflies') {
    const { lace, body } = made.butterfly();
    const copies = place([0, 0, 0], unit([.12, .55, .85]), .15, 1);
    return alone([{ shape: lace, surface: gold, copies }, { shape: body, surface: pearly, copies }], around([0, 0, 0], .92), 1.4);
  }
  if (id === 'crown') {
    const { metal: wire, stones, big } = made.crown(1);
    return alone([{ shape: wire, surface: gold, copies: still() }, { shape: made.gem(), surface: stone, copies: [...stones.flatMap((at, i) => place(at, [0, 1, 0], i, .034)), ...big.flatMap((at, i) => place(at, [0, 1, 0], i, .058))] }], [], 1.6);
  }
  if (id === 'card') return alone([{ shape: made.plate(3, 2), surface: { ...cardSurface, print: { size: [1.5, 1], words: [2.3, 1.2], ink: toLinear('#8a5f2b') } }, copies: place([0, 0, 0], unit([.12, 1, -.2]), 0, 1), print: { text: 'For you', wide: 2.3, high: 1.2, lines: 1 } }], [], 2);
  if (id === 'topper') return alone([{ shape: made.plate(3, 2, 0), surface: { ...gold, color: [.58, .34, .09], rough: .5, print: { size: [1.5, 1], words: [3, 2], ink: [1, 1, 1], cut: true } }, copies: [0, -.02, -.04].flatMap(z => [1, 0, 0, 0, 0, .95, .3, 0, 0, -.3, .95, z, 1, 1, 1, 0]), print: { text: 'Happy Birthday', wide: 3, high: 2, lines: 2, bold: .045 } }], [], 2);
  if (id === 'chocolates') {
    const { box, trim, cups, dark, milk, drizzle } = made.chocolates();
    const color = (hex: string) => ({ kind: 'plain' as const, color: toLinear(hex), rough: .4, shine: .7 });
    const copies = place([0, 0, 0], unit([0, 1, .55]), -.45, 1);
    return alone([[box, color('#f3eadb')], [trim, gold], [cups, color('#6b4426')], [dark, color('#3b2015')], [milk, color('#7d4b2a')], [drizzle, color('#f3e6d2')]].map(([shape, surface]) => ({ shape, surface, copies }) as Piece), [], 3.4);
  }
  if (id === 'glitter') return alone([{ shape: 'rose', surface: petal, copies: place([0, 0, 0], unit([.1, .8, .8]), 1.1, 1, [colorIds.indexOf('red'), 1, .85, 1]) }], [], 1.4);
  if (id === 'gems') return alone([
    { shape: 'rose', surface: petal, copies: place([0, 0, 0], unit([.1, .8, .8]), 1.1, 1, [colorIds.indexOf('red'), 1, .85, 0]) },
    { shape: made.gem(), surface: stone, copies: place(pin, [.05, .62, .74], 0, .15) },
  ], [], 1.4);
  return alone([
    { shape: 'rose', surface: petal, copies: place([0, 0, 0], unit([.1, .8, .8]), 1.1, 1, [colorIds.indexOf('blush'), 1, 1, 0]) },
    { shape: made.pearl(), surface: pearly, copies: place(pin, [0, 1, 0], 0, .15) },
  ], [], 1.4);
}

const base: Design = { ...firstDesign, ...plain, type: 'wrapped', size: 1, seed: 4, extras: [] };
const best: Record<TypeId, number> = { wrapped: 0, grand: 1, box: 3, basket: 0, round: 2, garden: 3, cascade: 2, arm: 0, posy: 3, boutonniere: 0, corsage: 0, single: 1, vase: 0 };
const paperColors: Partial<Record<Design['paper'], [Design['paperColor'], Design['liner'], Design['ribbonColor']]>> = { matte: ['blush', 'white', 'rose'], edged: ['white', 'white', 'navy'], gilded: ['black', 'black', 'champagne'], tissue: ['lavender', 'white', 'lavender'], mesh: ['champagne', 'white', 'champagne'], film: ['white', 'white', 'blush'], kraft: ['ivory', 'white', 'ivory'], tweed: ['white', 'white', 'black'],
  'two-tone': ['rose', 'ivory', 'ivory'], frosted: ['blush', 'white', 'white'], pearl: ['champagne', 'white', 'white'], dots: ['red', 'white', 'white'], newsprint: ['white', 'white', 'black'], burlap: ['white', 'white', 'white'], lace: ['white', 'blush', 'white'] };
/** Any design made of one flower, so the picture is about what holds it. */
const plainly = (flower: FlowerId, color: ColorId, stems: number, rest: Partial<Design>) => compose(settle({ ...base, green: 'none', filler: 'none', parts: [{ flower, color, stems }], ...rest }));
const basketOf = (rest: Partial<Design>) => plainly('rose', 'blush', 16, { type: 'basket', handle: 'none', ribbon: 'satin', ribbonColor: 'ivory', tie: 'bow', ...rest });

function* shots(): Generator<Shot> {
  for (const type of types) yield [`type-${type.id}`, withoutTable(compose(withType(applyLook(base, best[type.id]), type.id))), 200, 235];
  for (const index of looks.keys()) yield [`look-${index}`, withoutTable(compose(applyLook(lookFits(base, index) ? base : { ...base, type: 'grand' }, index))), 200, 235];
  for (const { id, colors } of flowers) for (const color of colors) yield [`bloom-${id}-${color}`, bloom(id, color), 160, 160];
  for (const { id } of [...greens, ...fillers]) if (id !== 'none') yield [`sprig-${id}`, sprig(id), 160, 160];
  for (const { id } of papers) if (id !== 'none' && id !== 'vase') {
    const [paperColor, liner, ribbonColor] = paperColors[id] ?? ['white', 'white', 'rose'];
    yield [`paper-${id}`, withoutTable(compose(settle(balance({ ...base, size: 0, green: 'none', filler: 'none', parts: [{ flower: 'rose', color: 'white', stems: 8 }], paper: id, paperColor, liner, ribbonColor })))), 160, 160];
  }
  for (const { id } of ribbons) yield [`ribbon-${id}`, bow(id), 160, 160];
  for (const { id } of ties) yield [`tie-${id}`, tied(id), 160, 160];
  for (const { id } of ribbonSizes) yield [`width-${id}`, tied('bow', id, true), 160, 160];
  for (const { id } of boxShapes) yield [`box-${id}`, withoutTable(compose(settle(balance({ ...applyLook(base, 1), type: 'box', size: 1, boxShape: id })))), 160, 160];
  const boxOf = (rest: Partial<Design>) => plainly('rose', 'blush', 20, { type: 'box', ribbon: 'satin', ribbonColor: 'white', tie: 'bow', ...rest });
  for (const { id } of boxFinishes) yield [`finish-${id}`, withoutTable(boxOf({ boxFinish: id, boxShape: 'square', paperColor: 'merlot' })), 160, 160];
  const vaseOf = (rest: Partial<Design>) => plainly('rose', 'blush', 14, { type: 'vase', ribbon: 'satin', ribbonColor: 'white', tie: 'bow', ...rest });
  for (const { id } of vaseShapes) yield [`vase-${id}`, withoutTable(vaseOf({ vaseShape: id })), 160, 160];
  for (const { id } of vaseFinishes) yield [`glaze-${id}`, withoutTable(vaseOf({ vaseShape: 'bowl', vaseFinish: id })), 160, 160];
  for (const { id } of frills) if (id !== 'none') yield [`frill-${id}`, withoutTable(plainly('rose', 'red', 14, { frill: id, wrapShape: 'smooth', paper: 'matte', paperColor: 'rose', liner: 'white', ribbon: 'satin', ribbonColor: 'white', tie: 'bow' })), 160, 160];
  for (const { id } of basketShapes) yield [`basket-${id}`, withoutTable(basketOf({ basketShape: id })), 160, 160];
  // Close enough to see how it is woven.
  for (const { id } of weaves) {
    const bouquet = basketOf({ weave: id, bowSpot: 'handle', handle: 'tall', tie: 'knot' });
    yield [`weave-${id}`, { ...withoutTable(bouquet), bounds: [[-1.6, 1.1, 4], [1.6, 1.1, 4], [-1.6, 4.3, 4], [1.6, 4.3, 4]] }, 160, 160];
  }
  for (const { id } of handles) if (id !== 'none') yield [`handle-${id}`, withoutTable(basketOf({ handle: id })), 160, 160];
  for (const { id } of wrapShapes) yield [`wrap-${id}`, withoutTable(plainly('rose', 'blush', id === 'cone' ? 8 : 16, { size: id === 'cone' ? 0 : 1, wrapShape: id, paper: 'matte', paperColor: 'rose', liner: 'white', ribbon: 'satin', ribbonColor: 'white', tie: 'bow' })), 200, 200];
  for (const { id } of extras) if (!alongside.includes(id)) yield [`extra-${id}`, extra(id), 160, 160];
}

let queue: Generator<Shot> | undefined;
let studio: Studio | undefined;
/** Takes the next few pictures, or returns an empty list once every one is saved. */
export async function next(count: number, wanted: string) {
  queue ??= shots();
  studio ??= new Studio(document.createElement('canvas'), true);
  const saved: [string, string][] = [];
  while (saved.length < count) {
    const { value } = queue.next();
    if (!value) break;
    const [name, bouquet, width, height] = value;
    if (wanted && !name.startsWith(wanted)) continue;
    const ready = await gather(bouquet);
    if (bouquet.type === 'posy' && !bouquet.blooms.length) fit(ready);
    studio.photograph(ready, width * 3, height * 3, { top: .02, bottom: .02, side: .02 });
    const small = document.createElement('canvas');
    [small.width, small.height] = [width, height];
    const paint = small.getContext('2d')!;
    paint.imageSmoothingQuality = 'high';
    paint.drawImage(studio.engine.canvas, 0, 0, width, height);
    saved.push([name, small.toDataURL('image/png')]);
  }
  return saved;
}

/** The pictures that take turns at the top of the home page: the three flowers people like best, the rest of the menu, then two celebrations. Each is one of the `scenes` below. */
const boxRoom = { top: .10, bottom: .05, side: .15 };
const wrapRoom = { top: .05, bottom: .05, side: .12 };
const fromMenu = menu.map(({ photo, name }) => ({ id: photo, name, room: photo === 'rose-box' ? boxRoom : wrapRoom }));
const roses = 'long-stem-roses';
const heroes: { id: string; name: string; room: Scene['room'] }[] = [
  // The favorites. `src/shared/daily.ts` opens the page with one of these and shows the other two next.
  ...fromMenu.filter(({ id }) => id === roses),
  { id: 'tulips', name: 'Tulip Bouquet', room: wrapRoom },
  { id: 'lilies', name: 'Lily Bouquet', room: wrapRoom },
  ...fromMenu.filter(({ id }) => id !== roses),
  { id: 'henna', name: 'Henna Night Bouquet', room: { top: .03, bottom: .05, side: .09 } },
  { id: 'anniversary', name: 'Anniversary Heart Box', room: boxRoom },
];
const seasonOf = (flower: FlowerId) => flowers.find(({ id }) => id === flower)!.season;
/** Each one without its background, but with its own shadow, so it stands on the page itself. */
export async function hero(index: number, side: number) {
  const chosen = heroes[index];
  if (!chosen) return;
  const design = sceneDesign(scenes[chosen.id]);
  const whole = compose(design);
  studio ??= new Studio(document.createElement('canvas'), true);
  const take = async (bouquet: Bouquet) => {
    studio!.photograph(await gather(bouquet), side, side, chosen.room);
    const flat = document.createElement('canvas');
    flat.width = flat.height = side;
    const paint = flat.getContext('2d', { willReadFrequently: true })!;
    paint.drawImage(studio!.engine.canvas, 0, 0);
    return paint.getImageData(0, 0, side, side);
  };
  const flowers = await take(withoutTable(whole));
  const placed = await take(whole);
  const table = await take({ ...whole, pieces: whole.pieces.slice(0, 1) });
  const picture = new ImageData(side, side);
  for (let i = 0; i < side * side * 4; i += 4) {
    const cover = flowers.data[i + 3] / 255;
    // The table is this much darker with the bouquet on it.
    let shade = 0;
    if (cover < .9) for (const c of [0, 1, 2]) shade += (1 - (placed.data[i + c] - flowers.data[i + c] * cover) / (1 - cover) / table.data[i + c]) / 3;
    const [x, y] = [i / 4 % side / side, Math.floor(i / 4 / side) / side];
    const edge = Math.min(1, x / .3, (1 - x) / .34, y / .2, (1 - y) / .05);
    shade = Math.min(1, Math.max(0, shade - .012)) * edge * edge * (3 - 2 * edge) * (1 - cover);
    const all = cover + shade;
    [47, 26, 34].forEach((ink, c) => { picture.data[i + c] = all ? (flowers.data[i + c] * cover + ink * shade) / all : 0; });
    picture.data[i + 3] = all * 255;
  }
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = side;
  sheet.getContext('2d')!.putImageData(picture, 0, 0);
  const [{ flower, color }] = design.parts;
  // Shown where the others show a price. The page takes a tint from `tone`.
  const season = menu.some(({ photo }) => photo === chosen.id) ? undefined : seasonOf(flower);
  return { id: chosen.id, name: chosen.name, tone: color, season, design: encode(design), picture: sheet.toDataURL('image/png') };
}

/**
 * Loose rose petals for the home page, side by side: each is a thin cupped sheet, narrow at the foot, whose edge rolls back.
 * They are white, so the page can tint them to match any bouquet.
 */
export async function petals(side: number) {
  const make = (seed: number, cup: number, roll: number, wide: number) => sheet(140, 60, (u, v) => {
    // From the middle out to the edge, so the edge is one clean line.
    const [a, b] = [Math.sin(u * Math.PI * 2) * v, -Math.cos(u * Math.PI * 2) * v];
    // Broad and softly rounded at the top, without a dip, which would read as a heart. It narrows to the foot.
    const x = a * wide * (.80 + .24 * b - .04 * b * b) + .07 * Math.sin(seed) * b;
    const y = b * (.92 + .05 * Math.sin(seed * 2 + a * 2));
    const top = Math.max(0, Math.min(1, (b + .55) / .9));
    const edge = Math.max(0, v - .66 - .08 * Math.sin(u * 11 + seed)) * top;
    const veins = Math.sin(Math.atan2(x, y + 1.25) * 46) * .0035 * v * (1 - edge * 2);
    const wave = Math.sin(u * Math.PI * 8 + seed) * .035 * v ** 5 * top;
    return { at: [x * (1 - edge * roll * .28), y - edge * roll * .30, cup * (x * x * .8 + (y + .15) ** 2 * .55) - edge * edge * roll * 4.2 + veins + wave], uv: [x, y] };
  });
  const surface = { kind: 'plain' as const, color: [.93, .90, .88] as [number, number, number], rough: .55, shine: .5, through: .3 };
  const poses: [shape: ReturnType<typeof make>, facing: Vec, spin: number][] = [
    [make(1, .55, .8, .98), unit([.25, .35, .9]), .35], [make(2.4, .75, 1.1, .98), unit([-.62, .3, .72]), -.7],
    [make(4.1, .6, .9, 1.04), unit([.2, .85, .5]), 1.9], [make(5.3, .7, 1.2, 1), unit([.5, -.3, .8]), 2.7],
  ];
  const step = 2.5;
  const pieces = poses.map(([shape, facing, spin], i): Piece => {
    const x = unit([Math.cos(spin), Math.sin(spin), 0]);
    const right = unit(cross(add(x, facing, -(x[0] * facing[0] + x[1] * facing[1] + x[2] * facing[2])), facing).map(value => -value) as Vec);
    const up = cross(facing, right);
    return { shape, surface, copies: [right[0], up[0], facing[0], (i - 1.5) * step, right[1], up[1], facing[1], 0, right[2], up[2], facing[2], 0, 1, 1, 1, 0] };
  });
  studio ??= new Studio(document.createElement('canvas'), true);
  const half = step * 2;
  studio.photograph(await gather({ ...alone(pieces, [[-half, 0, 0], [half, 0, 0], [0, step / 2, 0], [0, -step / 2, 0]], 5) }), side * 4, side, { top: 0, bottom: 0, side: 0 });
  return (studio.engine.canvas as HTMLCanvasElement).toDataURL('image/png');
}

/** Every other picture on the home page. Each shows something on the menu that matches the words beside it. */
type Scene = { type: TypeId; size: number; look: Partial<Design>; tone?: string; wide?: number; high?: number; room?: { top: number; bottom: number; side: number }; /** Only for the top of the page. */ heroOnly?: true };
const mix = (...list: [FlowerId, ColorId, number?][]) => list.map(([flower, color, stems = 1]) => ({ flower, color, stems }));
const pink = '#dcc4c4';
const scenes: Record<string, Scene> = {
  'hand-tied': { type: 'wrapped', size: 1, look: { parts: mix(['garden-rose', 'peach', 2], ['ranunculus', 'coral', 2], ['lisianthus', 'cream', 2]), filler: 'waxflower', green: 'eucalyptus', greenAmount: '1', paper: 'kraft', paperColor: 'ivory', liner: 'white', ribbon: 'satin', ribbonColor: 'merlot', tie: 'bow' } },
  'round-wrap': { type: 'wrapped', size: 1, look: { parts: mix(['garden-rose', 'pink', 2], ['ranunculus', 'blush', 2], ['lisianthus', 'white', 2]), filler: 'waxflower', green: 'none', paper: 'matte', paperColor: 'rose', liner: 'white', wrapShape: 'smooth', ribbon: 'satin', ribbonColor: 'white', tie: 'bow' } },
  'long-stem-roses': { type: 'wrapped', size: 1, look: { parts: mix(['rose', 'red']), filler: 'none', green: 'none', paper: 'none', ribbon: 'satin', ribbonColor: 'red', tie: 'tails' } },
  'tulips': { heroOnly: true, type: 'wrapped', size: 1, look: { parts: mix(['tulip', 'pink', 2], ['tulip', 'white']), filler: 'none', green: 'none', paper: 'matte', paperColor: 'ivory', liner: 'white', ribbon: 'satin', ribbonColor: 'rose', tie: 'bow' } },
  'lilies': { heroOnly: true, type: 'wrapped', size: 2, look: { parts: mix(['lily', 'white'], ['lily', 'pink']), filler: 'none', green: 'none', paper: 'matte', paperColor: 'sage', liner: 'white', ribbon: 'satin', ribbonColor: 'ivory', tie: 'bow' } },
  'rose-box': { type: 'box', size: 1, look: { parts: mix(['rose', 'blush']), filler: 'none', green: 'none', paperColor: 'black', ribbon: 'satin', ribbonColor: 'blush', tie: 'bow' } },
  'basket': { type: 'basket', size: 1, look: { parts: mix(['garden-rose', 'pink', 2], ['lisianthus', 'lavender', 2], ['spray-rose', 'cream', 2]), filler: 'waxflower', green: 'eucalyptus', greenAmount: '1', basketShape: 'round', weave: 'willow', basketColor: 'natural', handle: 'tall', bowSpot: 'front', lining: 'none', ribbon: 'satin', ribbonColor: 'ivory', tie: 'bow' } },
  'vase': { type: 'wrapped', size: 1, look: { parts: mix(['rose', 'orange', 2], ['gerbera', 'coral'], ['ranunculus', 'yellow', 2]), filler: 'none', green: 'ruscus', greenAmount: '1', paper: 'vase', ribbon: 'satin', ribbonColor: 'ivory', tie: 'bow' } },
  'engagement': { type: 'wrapped', size: 1, look: { parts: mix(['rose', 'white', 3], ['orchid', 'white'], ['ranunculus', 'white', 2]), filler: 'babys-breath', green: 'none', paper: 'matte', paperColor: 'white', liner: 'ivory', ribbon: 'satin', ribbonColor: 'champagne', tie: 'tails', ribbonSize: 'wide' } },
  'bridal': { type: 'garden', size: 1, room: { top: .06, bottom: .07, side: .14 }, look: { parts: mix(['peony', 'blush', 2], ['garden-rose', 'burgundy', 1], ['spray-rose', 'cream', 2]), filler: 'none', green: 'olive', greenAmount: '1', ribbon: 'satin', ribbonColor: 'ivory', tie: 'tails' } },
  'cascade': { high: 2460, type: 'cascade', size: 1, tone: pink, look: { parts: mix(['rose', 'white', 3], ['orchid', 'white', 1], ['spray-rose', 'cream', 2]), filler: 'babys-breath', green: 'eucalyptus', greenAmount: '1', ribbon: 'satin', ribbonColor: 'ivory', tie: 'tails' } },
  'henna': { high: 1200, type: 'grand', size: 1, tone: pink, look: { parts: mix(['rose', 'burgundy', 3], ['rose', 'red', 2]), filler: 'none', green: 'none', paper: 'gilded', paperColor: 'merlot', liner: 'merlot', ribbon: 'satin', ribbonColor: 'gold', tie: 'bow' } },
  'boutonniere': { high: 1200, type: 'boutonniere', size: 1, room: { top: .13, bottom: .08, side: .12 }, tone: pink, look: { parts: mix(['rose', 'white'], ['spray-rose', 'cream']), filler: 'babys-breath', green: 'eucalyptus', greenAmount: '1', ribbon: 'satin', ribbonColor: 'ivory', tie: 'bow' } },
  'anniversary': { high: 1200, type: 'box', size: 1, tone: pink, look: { parts: mix(['rose', 'red']), filler: 'none', green: 'none', boxShape: 'heart', paperColor: 'white', ribbon: 'satin', ribbonColor: 'red', tie: 'bow' } },
  'baby': { high: 1200, type: 'box', size: 0, tone: pink, look: { parts: mix(['spray-rose', 'white', 2], ['ranunculus', 'blush', 2], ['hydrangea', 'blue']), filler: 'waxflower', green: 'none', paperColor: 'blue', ribbon: 'satin', ribbonColor: 'white', tie: 'bow' } },
  'share': { type: 'wrapped', size: 2, wide: 1200, high: 630, look: {} },
};
const sceneDesign = ({ type, size, look }: Scene) =>
  settle(balance({ ...withType(applyLook(firstDesign, 0), type), ...plain, pattern: 'mixed', extras: [], ...look, type, size, seed: 4 }));
export async function scene(index: number, wanted: string) {
  const [id, chosen] = Object.entries(scenes)[index] ?? [];
  if (!id || !chosen) return;
  if (chosen.heroOnly || wanted && wanted !== id) return { id, picture: '' };
  const { tone, wide = 1200, high = 1500, room = { top: .06, bottom: .07, side: .09 } } = chosen;
  const bouquet = compose(sceneDesign(chosen));
  if (tone) bouquet.pieces[0].surface = { ...bouquet.pieces[0].surface, color: toLinear(tone) };
  studio ??= new Studio(document.createElement('canvas'), true);
  studio.photograph(await gather(bouquet), wide, high, room);
  return { id, picture: (studio.engine.canvas as HTMLCanvasElement).toDataURL('image/png') };
}
