/**
 * What customers can pick right now. The switches are in src/content/availability.json, and designer.md explains them.
 * Only the designer uses it, through src/designer/menu.ts. Saved links still open after a choice is switched off, with the closest choice in its place.
 */
import {
  availablePatterns, balance, basketColors, basketShapes, bowSpots, boxFinishes, boxFinishesFor, boxShapes, colors, extras, fillers, flowerOf, flowers, frills, greens, handles, hasPaper, linings, materials, metals, papers, patterns, ribbons, ribbonSizes, settle, ties, toppers, total, typeOf, types,
  vaseFinishes, vaseFinishesFor, vaseShapes, weaves, withType, wrapShapes, wrapShapesFor, type ColorId, type Design, type Flower, type Part,
} from './design';

type Switches = Record<string, boolean>;
export type Availability = Record<string, Switches | Record<string, Switches>>;
type Named = { id: string; name: string };

const palette = (list: Record<string, { name: string }>): Named[] => Object.entries(list).map(([id, { name }]) => ({ id, name }));
/** Leaving something out is always possible, so it has no switch. */
const some = (list: readonly Named[]) => list.filter(({ id }) => id !== 'none');
/** The size as it is written in the file. */
export const sizeId = (name: string) => name.toLowerCase().replaceAll(' ', '-');

/**
 * Every section of the file and what belongs in it, in the order the designer asks. Each supply is listed once,
 * and counts everywhere it’s used: paper colors are for the outside, the inner layer and the tissue in a basket.
 */
const sections = {
  types, flowers, patterns: patterns.filter(({ id }) => id !== 'mixed'), greenery: some(greens), fillers: some(fillers),
  wrapShapes, papers: papers.filter(({ id }) => id !== 'vase'), paperColors: palette(materials), frills: some(frills),
  boxShapes, boxFinishes, boxColors: palette(materials), vaseShapes, vaseFinishes,
  basketShapes, basketWeaves: weaves, basketHandles: handles, basketColors: palette(basketColors), basketLinings: some(linings),
  ribbons, ribbonColors: palette(materials), ribbonSizes, ties, bowSpots,
  extras, metals, toppers, writing: [{ id: 'letters', name: 'Letters in baby’s breath' }, { id: 'banner', name: 'A printed ribbon' }],
} satisfies Record<string, readonly Named[]>;
export type Section = keyof typeof sections;
/** Sections that go inside another choice: the sizes of each kind, and the colors of each flower. */
const nested = {
  sizes: types.map(({ id, sizes }) => ({ id, items: sizes.map(({ name }) => ({ id: sizeId(name), name })) })),
  flowerColors: flowers.map(({ id, colors: list }) => ({ id, items: list.map(color => ({ id: color, name: colors[color].name })) })),
};
/** The designer hides these when nothing in them is on. Every other section needs at least one choice. */
const optional: readonly string[] = ['patterns', 'greenery', 'fillers', 'frills', 'basketLinings', 'extras', 'writing'] satisfies Section[];

/** The whole file with everything switched on, for tests and for adding new choices. */
export const everything = (): Availability => ({
  ...Object.fromEntries(Object.entries(sections).map(([name, list]) => [name, Object.fromEntries(list.map(({ id }) => [id, true]))])),
  ...Object.fromEntries(Object.entries(nested).map(([name, list]) => [name, Object.fromEntries(list.map(({ id, items }) => [id, Object.fromEntries(items.map(item => [item.id, true]))]))])),
});

/** What is wrong with the file, in plain words. The build stops if there is anything. */
export function problems(given: unknown): string[] {
  const found: string[] = [];
  const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
  if (!isObject(given)) return ['The file must be a list of sections.'];
  const check = (path: string, value: unknown, ids: readonly string[], atLeastOne: boolean) => {
    if (!isObject(value)) { found.push(`"${path}" is missing.`); return; }
    for (const id of ids) if (!(id in value)) found.push(`"${path}" is missing "${id}".`); else if (typeof value[id] !== 'boolean') found.push(`"${path}" → "${id}" must be true or false, without quotes.`);
    for (const id of Object.keys(value)) if (!ids.includes(id)) found.push(`"${path}" → "${id}" isn’t on the menu. Check the spelling.`);
    if (atLeastOne && !ids.some(id => value[id] === true)) found.push(`"${path}" needs at least one true.`);
  };
  const known = [...Object.keys(sections), ...Object.keys(nested)];
  for (const name of Object.keys(given)) if (!known.includes(name)) found.push(`"${name}" isn’t a section. Check the spelling.`);
  for (const [name, list] of Object.entries(sections)) check(name, given[name], list.map(({ id }) => id), !optional.includes(name));
  for (const [name, list] of Object.entries(nested)) {
    const section = given[name];
    if (!isObject(section)) { found.push(`"${name}" is missing.`); continue; }
    for (const id of Object.keys(section)) if (!list.some(item => item.id === id)) found.push(`"${name}" → "${id}" isn’t on the menu. Check the spelling.`);
    for (const { id, items } of list) check(`${name} → ${id}`, section[id], items.map(item => item.id), true);
  }
  // Some choices only go with some others, so these always need one that goes with everything.
  const on = (name: string, id: string) => { const section = given[name]; return isObject(section) && section[id] === true; };
  if (!on('wrapShapes', 'pointed') && !on('wrapShapes', 'smooth')) found.push('"wrapShapes" needs "pointed" or "smooth", since the others don’t fit every bouquet.');
  if (!on('boxFinishes', 'smooth') && !on('boxFinishes', 'velvet')) found.push('"boxFinishes" needs "smooth" or "velvet", since wood only comes in square and long boxes.');
  if (!on('vaseFinishes', 'clear')) found.push('"vaseFinishes" needs "clear", since a mason jar only comes in glass.');
  return found;
}

/** Reads the switches. It expects a file that `problems` has nothing to say about. */
export function menuFrom(switches: Availability) {
  const on = (section: Section, id: string) => id === 'none' && !('none' in switches[section]) || section === 'patterns' && id === 'mixed' || (switches[section] as Switches)[id] === true;
  const pick = <T extends { id: string }>(section: Section, list: readonly T[]) => list.filter(({ id }) => on(section, id));
  const colorsOf = ({ id, colors: list }: Flower) => list.filter(color => (switches.flowerColors as Record<string, Switches>)[id][color]);
  const sizesOf = (design: Pick<Design, 'type'>) => typeOf(design).sizes.flatMap(({ name, fill }, index) => (switches.sizes as Record<string, Switches>)[design.type][sizeId(name)] ? [{ index, name, fill }] : []);
  const typesOn = pick('types', types);
  const flowersOn = pick('flowers', flowers);

  /** The same design with anything switched off replaced by the closest thing that is on, and the names of what was replaced. */
  function offered(design: Design): { design: Design; missing: string[] } {
    const missing: string[] = [];
    let next = settle(design);
    // This was a kind of paper before vases had their own type.
    if (next.paper === 'vase' && typeOf(next).base === 'paper') next = settle({ ...next, ...on('types', 'vase') ? { type: 'vase' as const } : {}, paper: 'matte' });
    if (!on('types', next.type)) {
      missing.push(typeOf(next).name);
      next = withType(next, (typesOn.find(({ group }) => group === typeOf(next).group) ?? typesOn[0]).id);
    }
    const sizes = sizesOf(next);
    if (!sizes.some(({ index }) => index === next.size)) {
      const { sizes: all, name } = typeOf(next);
      missing.push(`${name} in ${all[next.size].name.toLowerCase()}`);
      const wanted = all[next.size].fill;
      next = settle(balance({ ...next, size: sizes.reduce((best, item) => Math.abs(item.fill - wanted) < Math.abs(best.fill - wanted) ? item : best).index }));
    }
    const parts: Part[] = [];
    for (const part of next.parts) {
      let flower = flowerOf(part);
      if (!on('flowers', flower.id)) {
        missing.push(flower.plural);
        const { fill } = flower;
        const free = flowersOn.filter(({ id }) => !next.parts.some(other => other.flower === id) && !parts.some(other => other.flower === id));
        flower = (free.length ? free : flowersOn).reduce((best, item) => Math.abs(item.fill - fill) < Math.abs(best.fill - fill) ? item : best);
      }
      const list = colorsOf(flower);
      let color: ColorId = part.color;
      if (!list.includes(color)) {
        if (flower.id === part.flower) missing.push(`${colors[color].name} ${flower.plural.toLowerCase()}`);
        color = list.find(id => !next.parts.some(other => other.flower === flower.id && other.color === id)) ?? list[0];
      }
      const twin = parts.find(other => other.flower === flower.id && other.color === color);
      // Two flowers can end up the same, and then they are one.
      if (twin && (flower.id !== part.flower || color !== part.color)) twin.stems += part.stems;
      else parts.push({ flower: flower.id, color, stems: part.stems });
    }
    next = settle({ ...next, parts });
    if (total(next.parts) > typeOf(next).max) next = settle(balance(next));

    /** Swaps one choice, and says so only when it shows in this design. */
    const swap = <K extends keyof Design>(key: K, section: Section, list: readonly Named[], shows = true) => {
      const id = next[key] as string;
      if (on(section, id)) return;
      if (shows) missing.push(list.find(item => item.id === id)!.name);
      const instead = list.find(item => item.id !== 'none' && on(section, item.id)) ?? list.find(item => on(section, item.id));
      const none = list.some(item => item.id === 'none') && !sections[section].some(item => item.id === 'none');
      next = { ...next, [key]: none ? 'none' : instead!.id };
    };
    const { base } = typeOf(next);
    if (!on('patterns', next.pattern)) { missing.push(patterns.find(({ id }) => id === next.pattern)!.name); next = { ...next, pattern: 'mixed' }; }
    swap('green', 'greenery', greens);
    swap('filler', 'fillers', fillers);
    if (base === 'paper') {
      swap('paper', 'papers', papers);
      const paper = hasPaper(next);
      swap('wrapShape', 'wrapShapes', wrapShapesFor(next).concat(wrapShapes.filter(({ id }) => id === next.wrapShape)), paper);
      swap('frill', 'frills', frills, paper);
      swap('paperColor', 'paperColors', palette(materials), paper);
      swap('liner', 'paperColors', palette(materials), paper);
    } else if (base === 'box') {
      swap('boxShape', 'boxShapes', boxShapes);
      // A different shape can rule out the finish.
      next = settle(next);
      swap('boxFinish', 'boxFinishes', boxFinishesFor(next).concat(boxFinishes.filter(({ id }) => id === next.boxFinish)));
      swap('paperColor', 'boxColors', palette(materials), next.boxFinish !== 'wood');
    } else if (base === 'vase') {
      swap('vaseShape', 'vaseShapes', vaseShapes);
      next = settle(next);
      swap('vaseFinish', 'vaseFinishes', vaseFinishesFor(next).concat(vaseFinishes.filter(({ id }) => id === next.vaseFinish)));
    } else if (base === 'basket') {
      swap('basketShape', 'basketShapes', basketShapes);
      swap('weave', 'basketWeaves', weaves);
      swap('handle', 'basketHandles', handles);
      swap('basketColor', 'basketColors', palette(basketColors));
      swap('lining', 'basketLinings', linings);
      swap('liner', 'paperColors', palette(materials), next.lining !== 'none');
      if (next.handle === 'tall') swap('bowSpot', 'bowSpots', bowSpots);
    }
    swap('ribbon', 'ribbons', ribbons);
    swap('ribbonColor', 'ribbonColors', palette(materials));
    swap('ribbonSize', 'ribbonSizes', ribbonSizes, base !== 'pin' && base !== 'wrist');
    swap('tie', 'ties', ties);
    swap('topper', 'toppers', toppers, next.extras.includes('topper'));
    swap('metal', 'metals', metals, next.extras.length > 0);
    for (const id of next.extras) if (!on('extras', id)) missing.push(extras.find(item => item.id === id)!.name);
    next = { ...next, extras: next.extras.filter(id => on('extras', id)) };
    for (const id of ['letters', 'banner'] as const) if (next[id] && !on('writing', id)) { missing.push(sections.writing.find(item => item.id === id)!.name); next = { ...next, [id]: '' }; }
    return { design: settle(next), missing: [...new Set(missing)] };
  }

  return {
    offered, colorsOf, sizesOf, types: typesOn, flowers: flowersOn,
    greens: pick('greenery', greens), fillers: pick('fillers', fillers),
    papers: pick('papers', papers), frills: pick('frills', frills),
    boxShapes: pick('boxShapes', boxShapes), vaseShapes: pick('vaseShapes', vaseShapes),
    basketShapes: pick('basketShapes', basketShapes), weaves: pick('basketWeaves', weaves), handles: pick('basketHandles', handles), linings: pick('basketLinings', linings),
    ribbons: pick('ribbons', ribbons), ribbonSizes: pick('ribbonSizes', ribbonSizes), ties: pick('ties', ties), bowSpots: pick('bowSpots', bowSpots),
    extras: pick('extras', extras), metals: pick('metals', metals), toppers: pick('toppers', toppers),
    has: on,
    patternsFor: (design: Design) => patterns.filter(({ id }) => availablePatterns(design).includes(id) && on('patterns', id)),
    wrapShapesFor: (design: Design) => pick('wrapShapes', wrapShapesFor(design)),
    boxFinishesFor: (design: Design) => pick('boxFinishes', boxFinishesFor(design)),
    vaseFinishesFor: (design: Design) => pick('vaseFinishes', vaseFinishesFor(design)),
  };
}
