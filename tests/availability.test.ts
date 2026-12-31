import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import file from '../src/content/availability.json';
import { everything, menuFrom, problems, type Availability } from '../src/shared/availability';
import { applyLook, decode, encode, firstDesign, looks, settle, types, withType, type Design } from '../src/shared/design';

/** A copy of the full list with some choices switched off. */
function without(...paths: string[]) {
  const switches = structuredClone(everything()) as Record<string, any>;
  for (const path of paths) {
    const keys = path.split('.');
    const last = keys.pop()!;
    keys.reduce((at, key) => at[key], switches)[last] = false;
  }
  return switches as Availability;
}
const designs = types.flatMap(({ id }) => looks.map((_, look) => withType({ ...applyLook(firstDesign, look), extras: [...types.find(type => type.id === id)!.extras] }, id)));

it('has a switch for everything on the menu, and nothing else', () => {
  expect(problems(file)).toEqual([]);
});

it('explains every choice in designer.md', () => {
  const guide = readFileSync('designer.md', 'utf8');
  const names = (value: object): string[] => Object.entries(value).flatMap(([key, inner]) => typeof inner === 'object' ? [key, ...names(inner)] : [key]);
  const { sizes, ...rest } = file;
  for (const name of names(rest)) expect(guide.includes(`\`${name}\``) || new RegExp(`\\b${name}\\b`, 'i').test(guide), name).toBe(true);
});

it('says what is wrong with a file in plain words', () => {
  const broken = without() as Record<string, any>;
  broken.papers.krafft = true;
  delete broken.ribbons.satin;
  broken.ties.bow = 'true';
  broken.colours = {};
  broken.flowerColors.rose.beige = true;
  expect(problems(broken)).toEqual([
    '"colours" isn’t a section. Check the spelling.', '"papers" → "krafft" isn’t on the menu. Check the spelling.', '"ribbons" is missing "satin".',
    '"ties" → "bow" must be true or false, without quotes.', '"flowerColors → rose" → "beige" isn’t on the menu. Check the spelling.',
  ]);
  expect(problems(without('metals.gold', 'metals.silver'))).toEqual(['"metals" needs at least one true.']);
  expect(problems(without('frills.tissue', 'frills.tulle'))).toEqual([]);
  expect(problems(without('wrapShapes.pointed', 'wrapShapes.smooth'))).toHaveLength(1);
  expect(problems(without('vaseFinishes.clear'))).toHaveLength(1);
  expect(problems([])).toHaveLength(1);
  expect(problems({}).length).toBeGreaterThan(20);
});

it('leaves every design alone while everything is on', () => {
  const menu = menuFrom(everything());
  for (const design of designs) expect(menu.offered(design)).toEqual({ design, missing: [] });
});

it('swaps what is off for the closest thing that is on, and names it', () => {
  const red = settle({ ...applyLook(firstDesign, 1), type: 'wrapped', size: 1, wrapShape: 'fan', extras: ['crown', 'card'], note: 'Hi', banner: 'Ayşe' });
  const swap = (...paths: string[]) => menuFrom(without(...paths)).offered(red);
  expect(swap('flowerColors.rose.red')).toMatchObject({ design: { parts: [{ flower: 'rose', color: 'white' }] }, missing: ['Red roses'] });
  expect(swap('flowers.rose')).toMatchObject({ missing: ['Roses'] });
  expect(swap('flowers.rose').design.parts[0]).not.toMatchObject({ flower: 'rose' });
  expect(swap('types.wrapped')).toMatchObject({ design: { type: 'grand' }, missing: ['Wrapped Bouquet'] });
  expect(swap('sizes.wrapped.medium')).toMatchObject({ design: { size: 0 }, missing: ['Wrapped Bouquet in medium'] });
  expect(swap('wrapShapes.fan')).toMatchObject({ design: { wrapShape: 'pointed' }, missing: ['Layered fan'] });
  expect(swap('extras.crown', 'writing.banner')).toMatchObject({ design: { extras: ['card'], note: 'Hi', banner: '' }, missing: ['Crown', 'A printed ribbon'] });
  // One switch counts everywhere a supply is used: every kind of design, and both layers of paper.
  for (const { id } of types) expect(menuFrom(without('flowerColors.rose.red')).offered(withType(red, id)).missing, id).toEqual(['Red roses']);
  expect(menuFrom(without('paperColors.white')).offered({ ...red, paperColor: 'white', liner: 'white' })).toMatchObject({ design: { paperColor: 'ivory', liner: 'ivory' }, missing: ['White'] });
  // Something that isn’t in this design can go without a word.
  expect(swap('vaseShapes.cylinder', 'toppers.birthday')).toMatchObject({ missing: [] });
  // Wood only comes in square and long boxes.
  const wood = settle({ ...withType(firstDesign, 'box'), boxShape: 'long', boxFinish: 'wood' });
  expect(menuFrom(without('boxShapes.long', 'boxFinishes.smooth')).offered(wood).design).toMatchObject({ boxShape: 'round', boxFinish: 'velvet' });
});

it('opens links to the old glass vase as a vase arrangement', () => {
  const old = decode('1.wrapped.1.rose_red_12.mixed.none_1.none_1.vase_white_white.satin_red_bow.none.4')!;
  expect(menuFrom(everything()).offered(old)).toMatchObject({ design: { type: 'vase', vaseShape: 'cylinder', parts: [{ stems: 12 }] }, missing: [] });
});

it('never offers anything that is off, whatever is switched', () => {
  let state = 7;
  const next = () => (state = state * 48271 % 2147483647) / 2147483647;
  const scramble = (value: any): any => typeof value === 'boolean' ? next() < .45 : Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, scramble(inner)]));
  let tried = 0;
  for (let i = 0; tried < 40 && i < 4000; i++) {
    const switches = Object.fromEntries(Object.entries(everything()).map(([name, list]) => { let made = scramble(list); while (problems({ ...everything(), [name]: made }).length) made = scramble(list); return [name, made]; })) as Availability;
    if (problems(switches).length) continue;
    tried++;
    const menu = menuFrom(switches);
    for (const design of designs.filter((_, at) => at % 7 === i % 7)) {
      const { design: swapped } = menu.offered(design);
      const label = `${encode(design)} → ${encode(swapped)}`;
      // It is a possible design, with nothing left to replace.
      expect(decode(encode(swapped)), label).toEqual(swapped);
      expect(menu.offered(swapped), label).toEqual({ design: swapped, missing: [] });
      expect(menu.types.map(({ id }) => id), label).toContain(swapped.type);
      expect(menu.sizesOf(swapped).map(({ index }) => index), label).toContain(swapped.size);
      for (const { flower, color } of swapped.parts) expect((switches.flowerColors as any)[flower][color] && (switches.flowers as any)[flower], label).toBe(true);
      const shown: [section: string, id: Design[keyof Design]][] = [['ribbons', swapped.ribbon], ['ribbonColors', swapped.ribbonColor], ['ties', swapped.tie]];
      for (const [section, id] of shown) expect((switches[section] as any)[id as string], label).toBe(true);
      for (const id of swapped.extras) expect((switches.extras as any)[id], label).toBe(true);
    }
  }
  expect(tried).toBe(40);
});
