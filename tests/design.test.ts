import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { arrange, edgeOf, outlineOf } from '../src/designer/arrange';
import { unpack, type Mesh } from '../src/designer/scene/assets';
import heroes from '../src/content/heroes.json';
import { cross, dot, sub, unit } from '../src/designer/scene/math';
import { aim, compose, meshesFor, orbit, steady } from '../src/designer/scene/bouquet';
import list from '../src/designer/scene/flowers.json';
import { spell } from '../src/designer/scene/letters';
import scans from '../src/designer/scene/scans.json';
import { validateInquiry } from '../src/server/inquiry';
import { inquiryEmails } from '../src/server/notifications';
import {
  alongside, applyLook, availablePatterns, balance, bannerFits, basketColors, basketShapes, bowSpots, boxFinishes, boxFinishesFor, boxShapes, cleanWriting, decode, dress, encode, extras, fillers, firstDesign, flowers, frills, greens, handles, lettersFit, linings, lookFits, looks, papers, recipe, ribbons, ribbonSizes, settle, signs,
  ties, toppers, total, types, vaseFinishes, vaseFinishesFor, vaseShapes, weaves, withType, wrapShapes, wrapShapesFor, type BasketColorId, type Design,
} from '../src/shared/design';
import { inquiry } from './fixtures';

/** Every kind of bouquet in every ready-made look and size. */
const designs: Design[] = types.flatMap(type => looks.flatMap((_, look) => type.sizes.map((_, size) => applyLook({ type: type.id, size, seed: 4, extras: [...type.extras] }, look))));
/** A dome with everything a customer can write on it. */
const personal = settle({ ...applyLook(firstDesign, 1), type: 'grand', size: 3, extras: ['card', 'crown'], metal: 'silver', letters: 'AŞK♥', banner: 'İyi ki doğdun Ayşe', note: 'С любовью, “Mira” & Ali!' });
/** A box with every choice that was added last. */
const dressed = settle({ ...applyLook(firstDesign, 8), type: 'box', size: 2, boxShape: 'heart', ribbonSize: 'grand', fillerAmount: '3', filler: 'babys-breath', extras: ['butterflies', 'glitter', 'topper', 'lights', 'trim', 'foils', 'teddy'], butterflies: 12, glitter: 'some', topper: 'marry' });
/** A basket and a round wrap, with nothing left at its usual choice. */
const basket = settle(balance({ ...applyLook(firstDesign, 1), type: 'basket', size: 2, basketShape: 'oval', weave: 'splint', handle: 'tall', basketColor: 'whitewash', bowSpot: 'handle', lining: 'tissue', extras: ['card'], banner: 'İyi ki doğdun' }));
const smooth = settle({ ...firstDesign, wrapShape: 'smooth', paper: 'tweed', paperColor: 'black' });
/** Everything that came after those. */
const ruffled = settle({ ...firstDesign, wrapShape: 'ruffled', frill: 'tulle', paper: 'two-tone', tie: 'double' });
const jar = withType({ ...firstDesign, ribbon: 'raffia' }, 'vase');
const vase = settle({ ...jar, vaseShape: 'bowl', vaseFinish: 'gold' });
const trough = settle({ ...withType(firstDesign, 'box'), boxShape: 'long', boxFinish: 'wood' });
const newest = [ruffled, vase, trough, settle({ ...jar, vaseShape: 'jar' })];

it('gives every design a short code that reads back the same', () => {
  for (const design of [...designs, personal, dressed, basket, smooth, ...newest, ...(Object.keys(basketColors) as BasketColorId[]).map(basketColor => ({ ...basket, basketColor })), ...signs.map(({ look }) => dress(firstDesign, look)), ...ribbonSizes.map(({ id }) => ({ ...firstDesign, ribbonSize: id })), ...toppers.map(({ id }) => ({ ...firstDesign, topper: id })), { ...firstDesign, banner: 'x' }, { ...firstDesign, metal: 'silver' as const }]) expect(decode(encode(design))).toEqual(design);
  expect(Math.max(...designs.map(design => encode(design).length))).toBeLessThan(300);
  const longest = { ...personal, banner: 'Ж'.repeat(25), note: 'Ж'.repeat(200), wrapShape: 'smooth' as const };
  expect(decode(encode(longest))).toEqual(longest);
  // Still short enough for every mail app and browser.
  expect(encode(longest).length).toBeLessThan(1000);
});

it('keeps old links working', () => {
  // Links saved before writing was added, before ribbon sizes were, and with everything. Never change these lines.
  expect(decode('1.grand.1.rose_red_50.mixed.none_1.none_1.matte_black_black.satin_red_bow.card_crown.4')).toMatchObject({ type: 'grand', extras: ['card', 'crown'], metal: 'gold', letters: '', banner: '', note: '' });
  expect(decode('2.grand.3.rose_red_100.mixed.none_1.none_1.matte_black_black.satin_red_bow.card.4.silver.TE9WRQ.-.SGk')).toMatchObject({ metal: 'silver', letters: 'LOVE', note: 'Hi', ribbonSize: 'classic', boxShape: 'round', butterflies: 3 });
  expect(decode('3.box.2.rose_red_36.mixed.babys-breath_3.none_1.edged_white_white.satin_navy_bow.butterflies_teddy.4.gold.-.-.-.wide_heart_5_half_love')).toMatchObject({ ribbonSize: 'wide', boxShape: 'heart', butterflies: 5, glitter: 'half', topper: 'love', fillerAmount: '3' });
  // From before baskets and the round wrap: a pointed wrap, and nothing of a basket.
  expect(decode('4.basket.1.rose_red_24.mixed.none_1.none_1.matte_white_white.satin_red_bow.none.4.gold.-.-.-.classic_round_3_all_birthday.pointed_tall_braided_side_gray_front_tissue')).toMatchObject({ basketShape: 'tall', weave: 'braided', handle: 'side', basketColor: 'gray', bowSpot: 'front', lining: 'tissue' });
  expect(decode(encode(firstDesign))).toMatchObject({ wrapShape: 'pointed', basketShape: 'round' });
  for (const design of [basket, smooth]) expect(encode(design)).toMatch(/^4\./);
  expect(decode('5.wrapped.1.rose_red_12.mixed.none_1.none_1.two-tone_rose_ivory.lace_white_double.none.4.gold.-.-.-.classic_round_3_all_birthday.ruffled_round_willow_tall_natural_front_none.tulle_cylinder_clear_smooth')).toMatchObject({ wrapShape: 'ruffled', frill: 'tulle', tie: 'double', paper: 'two-tone' });
  expect(decode('1.wrapped.1.rose_red_12.mixed.none_1.none_1.vase_white_white.satin_red_bow.none.4')).toMatchObject({ type: 'wrapped', paper: 'vase' });
  for (const design of [ruffled, vase, trough]) expect(encode(design)).toMatch(/^5\./);
  expect(encode(firstDesign)).toMatch(/^1\./);
  expect(encode(personal)).toMatch(/^2\./);
  expect(encode(dressed)).toMatch(/^3\./);
});

it('refuses codes that aren’t a possible design', () => {
  const code = encode(firstDesign);
  const written = encode(personal).split('.');
  const swap = (at: number, value: string) => written.map((field, i) => i === at ? value : field).join('.');
  const packed = (text: string) => Buffer.from(text).toString('base64url');
  const bad = ['', 'x', null, 5, code.replace('1.', '2.'), code.replace('garden-rose', 'gold-rose'), code.replace('_blush_', '_blue_'), code.replace(/_\d+~/, '_0~'), code.replace(/_\d+~/, '_99~'),
    code.replace('.mixed.', '.heart.'), code.replace('satin', '<b>'), code.replace('.none.', '.crown_crown.'), `${code}.1`, `${code}\n`, code.replace(/\d+$/, '1000'), code.replace('_blush_white', '_constructor_white'),
    swap(0, '1'), swap(1, 'wrapped'), swap(9, 'crown'), swap(11, 'bronze'), swap(12, packed('LOVES')), swap(12, packed('love')), swap(13, packed('http://spam.example')), swap(13, packed('a@b.example')), swap(13, packed('x'.repeat(26))),
    swap(13, packed('line\nbreak')), swap(14, '%'), swap(14, '_w'), swap(14, ''), `${written.join('.')}.-`];
  const last = encode(dressed).split('.');
  for (const field of ['grand_heart_13_some_marry', 'grand_heart_0_some_marry', 'grand_heart_05_some_marry', 'huge_heart_12_some_marry', 'grand_star_12_some_marry', 'grand_heart_12_most_marry', 'grand_heart_12_some_hello', 'grand_heart_12_some', 'grand_heart_12_some_marry_x', '']) bad.push([...last.slice(0, -1), field].join('.'));
  const holder = encode(basket).split('.');
  for (const field of ['round_oval_splint_tall_whitewash_handle_tissue', 'pointed_star_splint_tall_whitewash_handle_tissue', 'pointed_oval_splint_side_whitewash_handle_tissue', 'pointed_oval_splint_tall_neon_handle_tissue', 'pointed_oval_splint_tall_whitewash_handle', 'pointed_oval_splint_tall_constructor_handle_tissue', '']) bad.push([...holder.slice(0, -1), field].join('.'));
  const last5 = (design: Design, value: string) => [...encode(design).split('.').slice(0, -1), value].join('.');
  bad.push(last5(ruffled, 'net_cylinder_clear_smooth'), last5(ruffled, 'tulle_bowl_clear_smooth'), last5(vase, 'none_jar_gold_smooth'), last5(vase, 'none_urn_gold_smooth'), last5(trough, 'none_cylinder_clear_glass'), encode(trough).replace('_long_', '_round_'));
  for (const value of bad) expect(decode(value), String(value)).toBeUndefined();
  // A corsage has no room for a crown.
  expect(decode(encode({ ...withType(firstDesign, 'corsage'), extras: ['crown'] }))).toBeUndefined();
});

it('keeps only words that can be printed', () => {
  expect(cleanWriting('letters', 'love you', 4)).toBe('LOVE');
  expect(cleanWriting('letters', 'a❤b!')).toBe('A♥B');
  expect(cleanWriting('banner', '  Mutlu   Yıllar <3 https://x.example')).toBe('Mutlu Yıllar 3 httpsx.exa');
  expect(cleanWriting('note', 'Anne’ye, sevgiyle!')).toBe('Anne’ye, sevgiyle!');
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÇĞİÖŞÜ♥') {
    const { points, width } = spell(letter, .1);
    expect(points.length, letter).toBeGreaterThan(5);
    expect(width).toBeGreaterThan(0);
  }
});

it('keeps stems within what each kind can hold', () => {
  for (const type of types) for (const flower of flowers) for (let size = 0; size < type.sizes.length; size++) for (const kinds of [1, 2, 3, 4]) {
    const design = balance({ ...withType(firstDesign, type.id), size, parts: Array.from({ length: kinds }, () => ({ flower: flower.id, color: flower.colors[0], stems: 1 })) });
    expect(total(design.parts), `${type.id} ${flower.id} ${size} ${kinds}`).toBeLessThanOrEqual(type.max);
    expect(design.parts.every(part => part.stems >= 1)).toBe(true);
  }
  expect(total(balance({ ...firstDesign, type: 'grand', size: 3, parts: [{ flower: 'rose', color: 'red', stems: 1 }] }).parts)).toBe(100);
  expect(total(balance({ ...firstDesign, type: 'grand', size: 5, parts: [{ flower: 'rose', color: 'red', stems: 1 }] }).parts)).toBe(200);
});

it('drops choices that no longer fit when the kind changes', () => {
  const heart = balance({ ...withType(applyLook(firstDesign, 6), 'grand'), pattern: 'heart', extras: ['card', 'crown'] });
  expect(availablePatterns(heart)).toContain('heart');
  expect(withType(heart, 'round')).toMatchObject({ pattern: 'mixed', extras: [] });
  expect(settle({ ...heart, parts: heart.parts.slice(0, 1) }).pattern).toBe('mixed');
  expect(withType(personal, 'posy')).toMatchObject({ extras: [], letters: '', banner: '', note: '' });
  expect(settle({ ...personal, size: 0 }).letters).toBe('A');
  expect(lettersFit(firstDesign)).toBe(0);
  // A small bunch has no room for a printed ribbon, a heart-shaped box has room for one letter, and only boxes have a shape.
  expect(bannerFits({ type: 'wrapped', size: 0 })).toBe(false);
  expect(settle({ ...personal, type: 'box', size: 2, boxShape: 'heart' }).letters).toBe('A');
  expect(withType(dressed, 'round')).toMatchObject({ boxShape: 'round', ribbonSize: 'grand' });
  expect(withType(dressed, 'corsage')).toMatchObject({ fillerAmount: '1', ribbonSize: 'classic' });
  // A look that draws a heart is only offered where the heart can be seen.
  const heartLook = looks.findIndex(({ look }) => look.pattern === 'heart');
  expect([lookFits({ ...firstDesign, size: 1 }, heartLook), lookFits(personal, heartLook)]).toEqual([false, true]);
  expect(applyLook(personal, heartLook).pattern).toBe('heart');
  // Only a basket keeps what belongs to a basket, and only paper has an edge.
  expect(withType(basket, 'box')).toMatchObject({ basketShape: 'round', handle: 'tall', basketColor: 'natural', bowSpot: 'front', lining: 'none' });
  expect(withType(smooth, 'basket').wrapShape).toBe('pointed');
  expect(withType(smooth, 'grand')).toMatchObject({ wrapShape: 'smooth', paper: 'tweed' });
  // There is no handle left to tie it to.
  expect(settle({ ...basket, handle: 'side' }).bowSpot).toBe('front');
  // Only what can really be made: a cone holds a few stems, wood has corners, and a jar is glass.
  expect(wrapShapesFor({ ...firstDesign, size: 3 }).map(({ id }) => id)).not.toContain('cone');
  expect(boxFinishesFor({ boxShape: 'heart' }).map(({ id }) => id)).toEqual(['smooth', 'velvet']);
  expect(vaseFinishesFor({ vaseShape: 'jar' }).map(({ id }) => id)).toEqual(['clear']);
  expect(withType(trough, 'vase')).toMatchObject({ boxShape: 'round', boxFinish: 'smooth' });
  expect(total(withType(personal, 'single').parts)).toBe(1);
  // Whatever it changes to, the result is still a possible design.
  for (const { id, sizes } of types) for (const size of sizes.keys()) for (const design of [heart, personal, dressed, basket, smooth, ...newest]) {
    const changed = settle(balance({ ...withType(design, id), size }));
    expect(decode(encode(changed)), `${id} ${size}`).toEqual(changed);
  }
});

describe('the picture', () => {
  const finite = (design: Design, view: 'side' | 'top') => {
    const bouquet = compose(design, view);
    expect(bouquet.blooms).toHaveLength(total(design.parts));
    const camera = aim(bouquet, 1.2, { top: .1, bottom: .1, side: .05 });
    const lists = [...bouquet.bounds, camera.from, camera.to, [camera.height], ...bouquet.pieces.flatMap(({ shape, copies }) => typeof shape === 'string' ? [copies] : [copies, shape.position])];
    expect(lists.every(list => list.every(Number.isFinite)), `${encode(design)} ${view}`).toBe(true);
    // Nothing is left out of the frame, or lost far away from it.
    expect(bouquet.reach).toBeLessThan(40);
    return bouquet;
  };

  it.each(types.map(({ id }) => id))('keeps every %s in the picture however it is turned', type => {
    const bouquet = compose(settle(balance({ ...firstDesign, type, size: 1 })), 'free');
    const from = orbit(bouquet, 1.2, { top: 0, bottom: 0, side: 0 });
    let furthest = 0;
    for (let turn = 0; turn < 6.28; turn += .5) for (const lift of [0, .5, 1, 2]) {
      const camera = from(steady({ turn, lift, zoom: 1, x: 0, y: 0 }));
      expect(camera.from[1]).toBeGreaterThan(0);
      const back = unit(sub(camera.from, camera.to));
      const right = unit(cross(camera.up, back));
      const above = cross(back, right);
      for (const point of bouquet.bounds) {
        const away = sub(point, camera.from);
        const depth = -dot(away, back) * camera.height;
        furthest = Math.max(furthest, Math.abs(dot(away, right) / depth / 1.2), Math.abs(dot(away, above) / depth));
      }
    }
    // 1 is the edge of the picture.
    expect(furthest).toBeGreaterThan(.5);
    expect(furthest).toBeLessThan(1.02);
  });
  it('opens every bouquet from the home page', () => {
    for (const { design } of heroes) expect(encode(decode(design)!)).toBe(design);
  });
  it.each(types.map(({ id }) => id))('builds every %s in both views, with every stem', type => {
    for (const design of designs.filter((design, i) => design.type === type && i % 3 === 0)) for (const view of ['side', 'top'] as const) finite(design, view);
  // Up to 200 roses at a time, so a busy computer gets longer.
  }, 60_000);

  it('builds every paper, box, ribbon and extra', () => {
    for (const { id } of papers) finite({ ...firstDesign, paper: id, extras: ['card'] }, 'side');
    for (const design of [personal, settle(balance({ ...personal, type: 'box', size: 2 }))]) finite(design, 'top');
    for (const { id } of boxShapes) for (const size of [0, 1, 2]) finite(balance({ ...dressed, size, boxShape: id }), size % 2 ? 'top' : 'side');
    for (const { id } of ribbonSizes) finite({ ...dressed, ribbonSize: id }, 'side');
    finite(settle(balance({ ...personal, size: 5, letters: 'EMİNE1', extras: ['card', 'lights', 'trim', 'foils', 'butterflies'] })), 'side');
    for (const { id } of ties) for (const ribbon of ribbons) finite({ ...firstDesign, tie: id, ribbon: ribbon.id }, 'side');
  });

  it('builds every basket and round wrap', () => {
    for (const { id: basketShape } of basketShapes) for (const { id: weave } of weaves) for (const { id: handle } of handles) for (const size of [0, 1, 2, 3])
      finite(settle(balance({ ...basket, basketShape, weave, handle, size, tie: ties[size % 3].id })), size % 2 ? 'top' : 'side');
    for (const { id: bowSpot } of bowSpots) for (const { id: lining } of linings) for (const { id: ribbon } of ribbons) for (const { id: tie } of ties)
      finite(settle({ ...basket, bowSpot, lining, ribbon, tie, extras: ['crown', 'topper', 'card', 'butterflies', 'lights', 'trim', 'foils'], letters: 'A' }), 'side');
    for (const wrapShape of ['pointed', 'smooth'] as const) for (const { id: paper } of papers) for (const type of ['wrapped', 'grand'] as const)
      finite(settle(balance({ ...withType(firstDesign, type), wrapShape, paper, extras: ['card', 'trim'] })), 'side');
  }, 60_000);

  it('gives the round wrap a level, round rim', () => {
    const rim = (wrapShape: Design['wrapShape']) => {
      const { pieces } = compose(settle({ ...firstDesign, wrapShape }));
      const paper = pieces.map(({ shape }) => typeof shape === 'string' ? [] : [...shape.position]).filter(list => list.length > 20_000 && list.length % 3 === 0);
      // The highest point of the paper in each direction, and how far out it is.
      const tops = Array.from({ length: 24 }, () => 0);
      for (const list of paper.slice(-2)) for (let i = 0; i < list.length; i += 3) {
        const [x, y, z] = [list[i], list[i + 1], list[i + 2]];
        if (Math.hypot(x, z) < 1) continue;
        const at = Math.floor((Math.atan2(x, z) / Math.PI + 1) * 11.999);
        tops[at] = Math.max(tops[at], y);
      }
      return Math.max(...tops.map((top, i) => Math.abs(top - tops[(i + 1) % 24])));
    };
    expect(rim('smooth')).toBeLessThan(.5);
    expect(rim('smooth')).toBeLessThan(rim('pointed') / 2);
  });

  it('keeps the flowers inside the basket, and clear of a tall handle', () => {
    for (const { id: basketShape } of basketShapes) for (const size of [0, 1, 2, 3]) {
      const design = settle(balance({ ...withType(applyLook(firstDesign, 1), 'basket'), size, basketShape }));
      const outline = outlineOf(design)!;
      const places = arrange(design);
      expect(places, basketShape).toHaveLength(total(design.parts));
      const reach = places.map(({ x, y }) => Math.hypot(x, y) / edgeOf(outline, x, y));
      const most = Math.max(...reach);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(Math.max(...places.map((place, i) => (place.x * x + place.y * y) / Math.hypot(place.x, place.y) > .7 ? reach[i] : 0)), `${basketShape} ${size}`).toBeGreaterThan(most * .5);
    }
  });

  it('is the same bouquet each time, and another one when rearranged', () => {
    const numbers = (design: Design) => compose(design).pieces.map(({ copies }) => [...copies]);
    expect(numbers(personal)).toEqual(numbers(personal));
    expect(numbers({ ...personal, seed: 5 })).not.toEqual(numbers(personal));
  });

  it('puts one stone or pearl in the middle of every flower', () => {
    const plainRoses = applyLook({ type: 'grand', size: 1, seed: 4 }, 1);
    const added = (extras: Design['extras'], more: Partial<Design> = {}) => {
      const [before, after] = [compose({ ...plainRoses, ...more }), compose({ ...plainRoses, ...more, extras })];
      return after.pieces.slice(before.pieces.length).map(({ copies }) => copies.length / 16);
    };
    expect(added(['gems'])).toEqual([50]);
    expect(added(['pearls'])).toEqual([50]);
    expect(added(['pearls', 'gems'])).toEqual([25, 25]);
    // Each butterfly is a pair of wings and a body.
    for (const butterflies of [1, 7, 12]) expect(added(['butterflies'], { butterflies })).toEqual([butterflies, butterflies]);
  });

  it('keeps the flowers inside the box, whatever its shape', () => {
    for (const { id } of boxShapes) for (const size of [0, 1, 2]) {
      const design = balance({ ...withType(applyLook(firstDesign, 1), 'box'), size, boxShape: id });
      const places = arrange(design);
      // A bag holds them the way a basket does.
      const outline = id === 'bag' ? outlineOf(design)! : id;
      const reach = places.map(({ x, y }) => Math.hypot(x, y) / edgeOf(outline, x, y));
      // It fills the shape: some flowers touch its edge on every side.
      const most = Math.max(...reach);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(Math.max(...places.map((place, i) => (place.x * x + place.y * y) / Math.hypot(place.x, place.y) > .7 ? reach[i] : 0)), `${id} ${size}`).toBeGreaterThan(most * .62);
    }
  });

  it('has a file for every flower and a small picture of every choice', () => {
    const wanted = new Set<string>(flowers.flatMap(flower => meshesFor(compose(balance({ ...firstDesign, green: 'none', filler: 'none', parts: [{ flower: flower.id, color: flower.colors[0], stems: 1 }] })).pieces)));
    for (const { id } of [...greens, ...fillers]) if (id !== 'none') wanted.add(id);
    for (const name of [...wanted, 'puff']) expect(Object.keys(list)).toContain(name);
    for (const name of Object.keys(list) as Mesh[]) {
      expect(existsSync(`public/designer/flowers/${name}.webp`), name).toBe(true);
      const { full, light } = unpack(name, gunzipSync(readFileSync(`public/designer/flowers/${name}.mesh`)));
      for (const { position, normal, uv, index } of [full, light]) {
        expect([position, normal, uv].every(list => list.every(Number.isFinite)), name).toBe(true);
        expect(index.every(at => at < position.length / 3), name).toBe(true);
      }
    }
    const all = (kind: string, items: readonly { id: string }[]) => items.filter(({ id }) => id !== 'none').map(({ id }) => `${kind}-${id}`);
    const small = [...all('type', types), ...all('sprig', greens), ...all('sprig', fillers), ...all('paper', papers.filter(({ id }) => id !== 'vase')), ...all('finish', boxFinishes), ...all('vase', vaseShapes), ...all('glaze', vaseFinishes), ...all('frill', frills), ...all('ribbon', ribbons), ...all('tie', ties), ...all('extra', extras.filter(({ id }) => !alongside.includes(id))), ...all('width', ribbonSizes), ...all('box', boxShapes), ...all('basket', basketShapes), ...all('weave', weaves), ...all('handle', handles), ...all('wrap', wrapShapes), ...looks.map((_, index) => `look-${index}`),
      ...flowers.flatMap(flower => flower.colors.map(color => `bloom-${flower.id}-${color}`))];
    for (const name of small) expect(existsSync(`public/designer/${name}.webp`), name).toBe(true);
  });

  it('credits every scan it uses', () => {
    for (const [name, { title, by, id }] of Object.entries(scans)) {
      expect(Object.keys(list)).toContain(name);
      expect(title && by && /^[a-f\d]{32}$/.test(id), name).toBeTruthy();
    }
  });

  it('keeps a heart together inside heart-shaped and square boxes', () => {
    const heartLook = looks.findIndex(({ look }) => look.pattern === 'heart');
    for (const boxShape of ['heart', 'square'] as const) for (const size of [1, 2]) for (const seed of [4, 9, 23]) {
      const places = arrange(settle(balance({ ...applyLook({ type: 'box', size, seed }, heartLook), boxShape })));
      const [outer, inner] = [0, 1].map(part => places.filter(place => place.part === part));
      const name = `${boxShape} ${size} ${seed}`;
      expect(inner.length, name).toBeGreaterThan(5);
      // None of the heart's flowers reaches the edge, where only the others are.
      const far = (list: typeof places) => Math.max(...list.map(({ x, y }) => Math.hypot(x, y) / edgeOf(boxShape, x, y)));
      expect(far(inner), name).toBeLessThan(far(outer) * .86);
      for (const place of inner) expect(Math.min(...inner.filter(other => other !== place).map(other => Math.hypot(other.x - place.x, other.y - place.y))), name).toBeLessThan(place.r * 2.4);
    }
  });

  it('draws a heart the same on both sides', () => {
    for (const type of ['grand', 'box'] as const) for (const size of type === 'grand' ? [0, 1, 2, 3, 4, 5] : [1, 2]) {
      const design = balance({ ...withType(applyLook(firstDesign, 1), type), size, pattern: 'heart', parts: [{ flower: 'rose', color: 'white', stems: 1 }, { flower: 'rose', color: 'red', stems: 1 }] });
      const inside = arrange(design).filter(place => place.part === 1);
      expect(Math.abs(inside.reduce((sum, place) => sum + place.x, 0) / inside.length), `${type} ${size}`).toBeLessThan(.35);
      // No bloom of the heart stands apart from the others.
      for (const place of inside) expect(Math.min(...inside.filter(other => other !== place).map(other => Math.hypot(other.x - place.x, other.y - place.y))), `${type} ${size}`).toBeLessThan(place.r * 2.1);
    }
  });
});

it('writes the design down the way a florist needs it', () => {
  const lines = Object.fromEntries(recipe(dressed).map(({ label, value }) => [label, value]));
  expect(lines).toMatchObject({ Box: 'Heart, white', Filler: 'Baby’s breath, around the edge', Ribbon: 'White extra wide satin, bow', Gifts: 'Teddy bear' });
  expect(lines['Fourth flower']).toMatch(/^\d+ red roses$/);
  const about = (design: Design) => Object.fromEntries(recipe(design).map(({ label, value }) => [label, value]));
  expect(about(basket)).toMatchObject({ Ribbon: expect.stringMatching(/, on the handle$/) });
  expect(about(basket).Basket).toMatch(/^Oval, whitewash split wood, tall handle, .* tissue$/);
  expect(about(smooth).Wrap).toMatch(/tweed.*smooth round edge$/);
  expect(about(ruffled).Wrap).toMatch(/^Two-tone paper in .* liner, ruffled edge, tulle ruffle inside$/);
  expect(about(vase)).toMatchObject({ Vase: 'Footed bowl, gold', Ribbon: 'Natural raffia, long tails' });
  expect(about(trough).Box).toBe('Long and low, natural wood');
  expect(about(firstDesign).Wrap).not.toMatch(/round/);
  expect(lines.Extras).toBe('12 gold butterflies, glitter on a few flowers, gold “Marry Me” topper, fairy lights, rhinestone band, gold-foil chocolates');
});

describe('a request with a design', () => {
  const send = (changes: object) => validateInquiry(inquiry({ item: 'custom', design: encode(firstDesign), ...changes }));

  it('needs a real design, and only then', () => {
    expect(send({})).toMatchObject({ ok: true, data: { item: 'custom', design: encode(firstDesign) } });
    for (const changes of [{ design: '' }, { design: 'nope' }, { item: 'roses' }]) expect(send(changes).ok).toBe(false);
  });

  it('puts the recipe and a link in both emails, and free text only in the owner’s', () => {
    const result = send({ note: 'Happy birthday, Elif' });
    if (!result.ok) throw new Error(result.message);
    const [lead, confirmation] = inquiryEmails(result.data);
    expect(lead.subject).toContain('Custom Wrapped Bouquet');
    for (const { text } of [lead, confirmation]) {
      for (const { label, value } of recipe(firstDesign)) expect(text).toContain(`${label}: ${value}`);
      expect(text).toContain(`/design?d=${encode(firstDesign)}`);
    }
    expect(lead.text).toContain('Happy birthday, Elif');
    expect(confirmation.text).not.toContain('Elif');
  });

  it('sends words written on the flowers to the owner only, even inside the link', () => {
    const result = send({ design: encode(personal) });
    if (!result.ok) throw new Error(result.message);
    const [lead, confirmation] = inquiryEmails(result.data);
    for (const words of [personal.letters, personal.banner, personal.note]) expect(lead.text).toContain(`“${words}”`);
    expect(lead.text).toContain(encode(personal));
    for (const words of [personal.letters, personal.banner, personal.note]) {
      expect(confirmation.text).not.toContain(words);
      expect(confirmation.text).not.toContain(Buffer.from(words).toString('base64url'));
    }
    const link = /\/design\?d=(\S+)/.exec(confirmation.text)![1];
    expect(decode(link)).toMatchObject({ type: 'grand', metal: 'silver', letters: '', banner: '', note: '' });
  });
});
