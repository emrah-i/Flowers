/**
 * Everything a custom bouquet can be made of, plus the short code that stores one.
 * The designer, the emails and the tests all read this file, so a choice only has to change here.
 */

export type TypeId = 'wrapped' | 'grand' | 'single' | 'box' | 'basket' | 'vase' | 'round' | 'garden' | 'cascade' | 'arm' | 'posy' | 'boutonniere' | 'corsage';
export type Base = 'paper' | 'box' | 'basket' | 'vase' | 'handle' | 'pin' | 'wrist';
export type BouquetType = {
  id: TypeId; name: string; group: 'gift' | 'wedding'; line: string; base: Base;
  /** `fill` is how many average roses it takes to fill this size. Bigger flowers need fewer stems. */
  sizes: readonly { name: string; fill: number }[]; size: number;
  max: number; patterns: readonly PatternId[]; extras: readonly ExtraId[];
};

const s = (name: string, fill: number) => ({ name, fill });
const gifts = ['teddy', 'balloon', 'candle', 'strawberries', 'spare-vase'] as const;
const giftExtras = ['card', 'crown', 'butterflies', 'pearls', 'gems', 'glitter', 'topper', 'lights', 'trim', 'chocolates', 'foils', ...gifts] as const;
const bridalExtras = ['pearls', 'gems', 'trim'] as const;
export const types: readonly BouquetType[] = [
  { id: 'wrapped', name: 'Wrapped Bouquet', group: 'gift', base: 'paper', line: 'Hand-tied and wrapped in paper, ready to give.',
    sizes: [s('Small', 6), s('Medium', 12), s('Large', 24), s('Extra large', 36)], size: 1, max: 60, patterns: ['mixed', 'grouped', 'rings', 'fade'], extras: giftExtras },
  { id: 'grand', name: 'Grand Dome', group: 'gift', base: 'paper', line: 'A big, tight dome in pleated paper, often called a ramo buchón.',
    sizes: [s('25', 25), s('50', 50), s('75', 75), s('100', 100), s('150', 150), s('200', 200)], size: 1, max: 240, patterns: ['mixed', 'heart', 'rings', 'grouped', 'fade'], extras: giftExtras },
  { id: 'single', name: 'Single Stem', group: 'gift', base: 'paper', line: 'One perfect flower, or just a few, in a slim wrap.',
    sizes: [s('One', 1), s('Three', 3), s('Five', 5)], size: 0, max: 7, patterns: ['mixed'], extras: ['card', 'glitter', ...gifts] },
  { id: 'box', name: 'Flower Box', group: 'gift', base: 'box', line: 'Set close together in a box, a wooden trough, or a flower bag.',
    sizes: [s('Small', 12), s('Medium', 20), s('Large', 36)], size: 1, max: 60, patterns: ['mixed', 'heart', 'rings', 'grouped', 'fade'], extras: giftExtras },
  { id: 'basket', name: 'Flower Basket', group: 'gift', base: 'basket', line: 'Spilling over the rim of a woven basket, with or without a handle.',
    sizes: [s('Small', 12), s('Medium', 24), s('Large', 45), s('Extra large', 75)], size: 1, max: 110, patterns: ['mixed', 'rings', 'grouped', 'fade'], extras: giftExtras },
  { id: 'vase', name: 'Vase Arrangement', group: 'gift', base: 'vase', line: 'Arranged in water, ready to set on the table.',
    sizes: [s('Small', 10), s('Medium', 18), s('Large', 30), s('Extra large', 45)], size: 1, max: 70, patterns: ['mixed', 'rings', 'grouped', 'fade'], extras: giftExtras.filter(id => id !== 'spare-vase') },
  { id: 'round', name: 'Round Bridal', group: 'wedding', base: 'handle', line: 'The classic: a smooth, even dome to carry in two hands.',
    sizes: [s('Small', 18), s('Classic', 26), s('Full', 36)], size: 1, max: 60, patterns: ['mixed', 'rings', 'grouped', 'fade'], extras: bridalExtras },
  { id: 'garden', name: 'Garden Bridal', group: 'wedding', base: 'handle', line: 'Looser and wider, with greenery reaching past the flowers.',
    sizes: [s('Small', 16), s('Classic', 24), s('Full', 34)], size: 1, max: 60, patterns: ['mixed', 'grouped', 'fade'], extras: bridalExtras },
  { id: 'cascade', name: 'Cascade', group: 'wedding', base: 'handle', line: 'A full top that trails down to a point, for a formal dress.',
    sizes: [s('Small', 24), s('Classic', 34), s('Full', 46)], size: 1, max: 70, patterns: ['mixed', 'grouped', 'fade'], extras: bridalExtras },
  { id: 'arm', name: 'Arm Bouquet', group: 'wedding', base: 'handle', line: 'Long stems, tied once and rested along the arm.',
    sizes: [s('Slim', 7), s('Classic', 12), s('Full', 18)], size: 1, max: 36, patterns: ['mixed', 'fade'], extras: [] },
  { id: 'posy', name: 'Posy', group: 'wedding', base: 'handle', line: 'Small and light, for bridesmaids, flower girls, or the toss.',
    sizes: [s('Mini', 7), s('Classic', 11), s('Full', 16)], size: 1, max: 32, patterns: ['mixed', 'rings', 'grouped'], extras: bridalExtras },
  { id: 'boutonniere', name: 'Boutonniere', group: 'wedding', base: 'pin', line: 'One or two blooms pinned to a lapel.',
    sizes: [s('Small', 1), s('Classic', 2), s('Full', 3)], size: 1, max: 5, patterns: ['mixed'], extras: [] },
  { id: 'corsage', name: 'Wrist Corsage', group: 'wedding', base: 'wrist', line: 'A few small blooms on a ribbon band.',
    sizes: [s('Small', 3), s('Classic', 5), s('Full', 7)], size: 1, max: 10, patterns: ['mixed'], extras: ['pearls', 'gems'] },
];

/** Flower colors, as four tones from the lightest petal edge to the deepest fold. The last four are painted on by hand. */
export const colors = {
  white: { name: 'White', tones: ['#fffefa', '#fbf8f0', '#ece4d0', '#bdb38f'] },
  cream: { name: 'Cream', tones: ['#fffaf0', '#f9ecd5', '#ead3ac', '#c5a574'] },
  blush: { name: 'Blush', tones: ['#fdeee9', '#f6d3cb', '#e6b0a7', '#c0817a'] },
  pink: { name: 'Pink', tones: ['#fbd3de', '#f2a5bb', '#de7898', '#ad4a6c'] },
  fuchsia: { name: 'Hot pink', tones: ['#f47fb1', '#de3f86', '#b9226a', '#7f1249'] },
  peach: { name: 'Peach', tones: ['#ffe2cb', '#fac29c', '#ea9a70', '#bd6a45'] },
  coral: { name: 'Coral', tones: ['#ffab97', '#f77f69', '#db5846', '#a03529'] },
  orange: { name: 'Orange', tones: ['#ffc07a', '#f7963a', '#dd711c', '#a34a0f'] },
  yellow: { name: 'Yellow', tones: ['#fff0a3', '#fcd34d', '#e9ae22', '#b57b12'] },
  red: { name: 'Red', tones: ['#e8505a', '#c81e32', '#9c1023', '#630815'] },
  burgundy: { name: 'Burgundy', tones: ['#a3395a', '#7c1c3b', '#591028', '#350817'] },
  mauve: { name: 'Dusty mauve', tones: ['#e9cfd6', '#cfa3b0', '#b07d8d', '#815363'] },
  lavender: { name: 'Lavender', tones: ['#ebdff6', '#cdb5e6', '#a98bcb', '#78599e'] },
  purple: { name: 'Purple', tones: ['#a987d0', '#7f55b0', '#5c3689', '#3a1d5c'] },
  blue: { name: 'Blue', tones: ['#cbdcf5', '#94b4e6', '#6489c8', '#3d5c98'] },
  green: { name: 'Green', tones: ['#e4edbf', '#c0d389', '#94ae5c', '#647d37'] },
  navy: { name: 'Painted navy', tones: ['#3f5288', '#1f3163', '#121f45', '#080f28'] },
  black: { name: 'Painted black', tones: ['#4b464c', '#2a262b', '#171418', '#09080a'] },
  emerald: { name: 'Painted green', tones: ['#8fcf5a', '#58a83a', '#357a28', '#1b4a17'] },
  gold: { name: 'Painted gold', tones: ['#f0cf86', '#d3a144', '#a87524', '#6d4712'] },
} as const;
export type ColorId = keyof typeof colors;

export type FlowerId = 'rose' | 'garden-rose' | 'spray-rose' | 'peony' | 'ranunculus' | 'lisianthus' | 'tulip' | 'carnation'
  | 'hydrangea' | 'lily' | 'orchid' | 'calla' | 'dahlia' | 'anemone' | 'gerbera' | 'sunflower';
export type Flower = {
  id: FlowerId; name: string; plural: string; colors: readonly ColorId[];
  /** Width of one open bloom, in inches. */ width: number;
  /** How much of a bouquet one stem fills, next to a rose. */ fill: number;
  /** Best months, only for flowers that have a real off-season. */ season?: string;
};
export const flowers: readonly Flower[] = [
  { id: 'rose', name: 'Rose', plural: 'Roses', width: 2.6, fill: 1, colors: ['red', 'white', 'cream', 'blush', 'pink', 'fuchsia', 'peach', 'coral', 'orange', 'yellow', 'burgundy', 'mauve', 'lavender', 'purple', 'blue', 'navy', 'black', 'emerald', 'gold'] },
  { id: 'garden-rose', name: 'Garden rose', plural: 'Garden roses', width: 3.3, fill: 1.5, colors: ['blush', 'white', 'cream', 'pink', 'peach', 'coral', 'yellow', 'burgundy', 'mauve'] },
  { id: 'peony', name: 'Peony', plural: 'Peonies', width: 4.1, fill: 2, season: 'April to June', colors: ['blush', 'white', 'pink', 'fuchsia', 'coral', 'burgundy'] },
  { id: 'ranunculus', name: 'Ranunculus', plural: 'Ranunculus', width: 2.2, fill: .75, season: 'January to May', colors: ['white', 'cream', 'blush', 'pink', 'fuchsia', 'peach', 'coral', 'orange', 'yellow', 'red', 'burgundy'] },
  { id: 'tulip', name: 'Tulip', plural: 'Tulips', width: 2.1, fill: .8, season: 'January to May', colors: ['white', 'cream', 'yellow', 'orange', 'coral', 'red', 'pink', 'fuchsia', 'lavender', 'purple', 'burgundy'] },
  { id: 'spray-rose', name: 'Spray rose', plural: 'Spray roses', width: 2.9, fill: 1.2, colors: ['white', 'cream', 'blush', 'pink', 'fuchsia', 'peach', 'coral', 'yellow', 'red', 'burgundy', 'mauve', 'lavender'] },
  { id: 'lisianthus', name: 'Lisianthus', plural: 'Lisianthus', width: 2.7, fill: 1.1, colors: ['white', 'cream', 'blush', 'pink', 'peach', 'lavender', 'purple', 'green'] },
  { id: 'hydrangea', name: 'Hydrangea', plural: 'Hydrangeas', width: 5.4, fill: 4, colors: ['white', 'blue', 'pink', 'lavender', 'purple', 'green'] },
  { id: 'carnation', name: 'Carnation', plural: 'Carnations', width: 2.6, fill: 1, colors: ['white', 'cream', 'blush', 'pink', 'fuchsia', 'peach', 'red', 'burgundy', 'lavender', 'purple', 'green'] },
  { id: 'lily', name: 'Lily', plural: 'Lilies', width: 5, fill: 2.4, colors: ['white', 'pink', 'fuchsia', 'yellow', 'orange', 'burgundy'] },
  { id: 'orchid', name: 'Orchid', plural: 'Orchids', width: 3.3, fill: 1.3, colors: ['white', 'blush', 'fuchsia', 'lavender', 'purple', 'yellow', 'green'] },
  { id: 'calla', name: 'Calla lily', plural: 'Calla lilies', width: 2.5, fill: 1, colors: ['white', 'cream', 'blush', 'pink', 'yellow', 'orange', 'burgundy', 'purple'] },
  { id: 'dahlia', name: 'Dahlia', plural: 'Dahlias', width: 3.9, fill: 1.9, season: 'July to October', colors: ['white', 'cream', 'blush', 'pink', 'peach', 'coral', 'orange', 'yellow', 'red', 'burgundy', 'purple'] },
  { id: 'anemone', name: 'Anemone', plural: 'Anemones', width: 2.8, fill: 1, season: 'November to May', colors: ['white', 'blush', 'pink', 'fuchsia', 'red', 'burgundy', 'lavender', 'purple', 'blue'] },
  { id: 'gerbera', name: 'Gerbera daisy', plural: 'Gerbera daisies', width: 3.7, fill: 1.7, colors: ['white', 'cream', 'blush', 'pink', 'fuchsia', 'peach', 'coral', 'orange', 'yellow', 'red', 'burgundy'] },
  { id: 'sunflower', name: 'Sunflower', plural: 'Sunflowers', width: 4.6, fill: 2.4, season: 'June to October', colors: ['yellow', 'orange', 'burgundy'] },
];

const named = <T extends string>(...list: readonly (readonly [T, string])[]) => list.map(([id, name]) => ({ id, name }));

export const fillers = named(['none', 'None'], ['babys-breath', 'Baby’s breath'], ['waxflower', 'Waxflower'], ['limonium', 'Limonium'], ['astilbe', 'Astilbe']);
export const greens = named(['none', 'None'], ['eucalyptus', 'Eucalyptus'], ['ruscus', 'Ruscus'], ['olive', 'Olive'], ['fern', 'Fern'], ['dusty-miller', 'Dusty miller']);
export const amounts = named(['1', 'A little'], ['2', 'Plenty']);
/** Filler can also ring the whole bouquet. */
export const fillerAmounts = [...amounts, { id: '3', name: 'Around the edge' }] as const;
export const patterns = named(['mixed', 'Mixed'], ['grouped', 'In groups'], ['rings', 'In rings'], ['fade', 'Color fade'], ['heart', 'Heart']);
export const papers = named(['matte', 'Matte paper'], ['gilded', 'Gold-edged paper'], ['edged', 'Ribbon-edged paper'], ['kraft', 'Kraft paper'], ['tissue', 'Tissue'], ['film', 'Clear film'], ['mesh', 'Mesh'], ['tweed', 'Woven tweed'], ['two-tone', 'Two-tone paper'], ['frosted', 'Frosted paper'], ['pearl', 'Pearl paper'], ['dots', 'Polka dot'], ['newsprint', 'Newspaper print'], ['burlap', 'Burlap'], ['lace', 'Lace'], ['vase', 'Glass vase'], ['none', 'No paper']);
export const ribbons = named(['satin', 'Satin'], ['velvet', 'Velvet'], ['organza', 'Sheer organza'], ['grosgrain', 'Grosgrain'], ['twine', 'Twine'], ['chiffon', 'Frayed chiffon'], ['lace', 'Lace'], ['burlap', 'Burlap'], ['raffia', 'Raffia']);
export const ties = named(['bow', 'Bow'], ['double', 'Double bow'], ['tails', 'Long tails'], ['knot', 'Simple wrap']);
export const extras = named(['card', 'Message card'], ['crown', 'Crown'], ['butterflies', 'Butterflies'], ['pearls', 'Pearl pins'], ['gems', 'Rhinestone pins'], ['glitter', 'Glitter'], ['topper', 'Word topper'], ['lights', 'Fairy lights'],
  ['trim', 'Rhinestone band'], ['chocolates', 'Box of chocolates'], ['foils', 'Gold-foil chocolates'], ['teddy', 'Teddy bear'], ['balloon', 'Balloon'], ['candle', 'Scented candle'], ['strawberries', 'Chocolate-covered strawberries'], ['spare-vase', 'Glass vase to keep']);
/** Gifts that come alongside. They are written down with the design, but not drawn. */
export const alongside: readonly ExtraId[] = gifts;
export const ribbonSizes = named(['slim', 'Slim'], ['classic', 'Classic'], ['wide', 'Wide'], ['grand', 'Extra wide']);
export const boxShapes = named(['round', 'Round'], ['square', 'Square'], ['heart', 'Heart'], ['long', 'Long and low'], ['bag', 'Flower bag']);
export const boxFinishes = named(['smooth', 'Smooth'], ['velvet', 'Velvet'], ['wood', 'Natural wood']);
/** How the paper is folded: corners like petals, one smooth line, tall sheets behind, one point at the foot, sharp pleats, or soft waves. */
export const wrapShapes = named(['pointed', 'Pointed'], ['smooth', 'Round'], ['fan', 'Layered fan'], ['cone', 'Cone'], ['pleated', 'Pleated'], ['ruffled', 'Ruffled']);
/** A soft ring between the flowers and the paper. */
export const frills = named(['none', 'None'], ['tissue', 'Tissue frill'], ['tulle', 'Tulle ruffle']);
export const vaseShapes = named(['cylinder', 'Cylinder'], ['flared', 'Flared'], ['cube', 'Cube'], ['jar', 'Mason jar'], ['bowl', 'Footed bowl']);
export const vaseFinishes = named(['clear', 'Clear glass'], ['white', 'White ceramic'], ['black', 'Black ceramic'], ['gold', 'Gold']);
export const basketShapes = named(['round', 'Round'], ['oval', 'Oval'], ['rectangle', 'Rectangle'], ['tall', 'Tall and round']);
export const weaves = named(['willow', 'Willow'], ['braided', 'Braided seagrass'], ['splint', 'Split wood']);
export const handles = named(['tall', 'Tall handle'], ['side', 'Side handles'], ['none', 'No handle']);
/** Where a basket's ribbon goes. Only a tall handle can carry it. */
export const bowSpots = named(['front', 'Around the basket'], ['handle', 'On the handle']);
export const linings = named(['none', 'No tissue'], ['tissue', 'Tissue around the rim']);
export const glitters = named(['all', 'Every flower'], ['half', 'Half of them'], ['some', 'A few']);
export const toppers = named(['birthday', 'Happy Birthday'], ['love', 'I Love You'], ['anniversary', 'Happy Anniversary'], ['congrats', 'Congratulations'], ['marry', 'Marry Me'], ['valentine', 'Be My Valentine'], ['mother', 'Happy Mother’s Day'], ['grad', 'Congrats Grad'], ['thanks', 'Thank You'], ['getwell', 'Get Well Soon'], ['baby', 'Welcome Baby']);
export const mostButterflies = 12;
export const metals = named(['gold', 'Gold'], ['silver', 'Silver']);
/** Extras that come in gold or silver. */
export const metalExtras: readonly ExtraId[] = ['crown', 'butterflies', 'topper'];

export type FillerId = typeof fillers[number]['id'];
export type GreenId = typeof greens[number]['id'];
export type Amount = typeof amounts[number]['id'];
export type PatternId = typeof patterns[number]['id'];
export type PaperId = typeof papers[number]['id'];
export type RibbonId = typeof ribbons[number]['id'];
export type TieId = typeof ties[number]['id'];
export type ExtraId = typeof extras[number]['id'];
export type MetalId = typeof metals[number]['id'];
export type FillerAmount = typeof fillerAmounts[number]['id'];
export type RibbonSizeId = typeof ribbonSizes[number]['id'];
export type BoxShapeId = typeof boxShapes[number]['id'];
export type BoxFinishId = typeof boxFinishes[number]['id'];
export type WrapShapeId = typeof wrapShapes[number]['id'];
export type FrillId = typeof frills[number]['id'];
export type VaseShapeId = typeof vaseShapes[number]['id'];
export type VaseFinishId = typeof vaseFinishes[number]['id'];
export type BasketShapeId = typeof basketShapes[number]['id'];
export type WeaveId = typeof weaves[number]['id'];
export type HandleId = typeof handles[number]['id'];
export type BowSpotId = typeof bowSpots[number]['id'];
export type LiningId = typeof linings[number]['id'];
export type GlitterId = typeof glitters[number]['id'];
export type TopperId = typeof toppers[number]['id'];

/** Paper, box and ribbon colors: the main tone, a shaded fold, and a highlight. */
export const materials = {
  white: { name: 'White', tones: ['#fbfaf8', '#dfdcd8', '#ffffff'] },
  ivory: { name: 'Ivory', tones: ['#f6ecd9', '#dccbab', '#fffaf0'] },
  champagne: { name: 'Champagne', tones: ['#dfc7a0', '#bb9d70', '#f4e6cb'] },
  blush: { name: 'Blush', tones: ['#f3cfcb', '#d9a49f', '#fde9e6'] },
  rose: { name: 'Dusty rose', tones: ['#c98792', '#a2606c', '#e6b7be'] },
  red: { name: 'Red', tones: ['#b81a30', '#840d1e', '#e25565'] },
  merlot: { name: 'Merlot', tones: ['#6a1a38', '#430c21', '#9a4263'] },
  lavender: { name: 'Lavender', tones: ['#c9b6de', '#a18abb', '#e6dbf2'] },
  blue: { name: 'Powder blue', tones: ['#bccfe0', '#91a9c0', '#dfe9f2'] },
  sage: { name: 'Sage', tones: ['#a9b89f', '#80927a', '#cfd9c7'] },
  green: { name: 'Forest', tones: ['#2f4a3b', '#1b2f25', '#5b7a68'] },
  black: { name: 'Black', tones: ['#27232a', '#121015', '#57515c'] },
  gold: { name: 'Gold', tones: ['#b9945a', '#8a6a3a', '#e3cda2'] },
  coral: { name: 'Coral', tones: ['#ee8a76', '#c4604f', '#f9b9aa'] },
  fuchsia: { name: 'Hot pink', tones: ['#cf3b7f', '#98225a', '#ec83b0'] },
  purple: { name: 'Purple', tones: ['#7a539f', '#543574', '#a88bc4'] },
  navy: { name: 'Navy', tones: ['#26365f', '#141f3c', '#566892'] },
} as const;
export type MaterialId = keyof typeof materials;

/** Basket colors, the stains and paints they are usually sold in: the strands, and what shows in their grain. */
export const basketColors = {
  natural: { name: 'Natural', tones: ['#cda472', '#9a713f'] },
  honey: { name: 'Honey', tones: ['#b97a3c', '#7d4a1d'] },
  brown: { name: 'Brown', tones: ['#7d4e2d', '#4a2a15'] },
  dark: { name: 'Dark brown', tones: ['#47291a', '#26140b'] },
  whitewash: { name: 'Whitewash', tones: ['#e9e2d6', '#b08f6a'] },
  white: { name: 'White', tones: ['#f8f6f2', '#dcd6cc'] },
  gray: { name: 'Gray', tones: ['#a19c95', '#6d675f'] },
  black: { name: 'Black', tones: ['#2a2628', '#141113'] },
  pink: { name: 'Soft pink', tones: ['#f0c3c6', '#cf9498'] },
  lavender: { name: 'Lavender', tones: ['#c7b5dc', '#9a86b5'] },
  blue: { name: 'Powder blue', tones: ['#b5cadd', '#869fb8'] },
  sage: { name: 'Sage', tones: ['#a9b89f', '#7b8d74'] },
} as const;
export type BasketColorId = keyof typeof basketColors;

export type Part = { flower: FlowerId; color: ColorId; stems: number };
export type Design = {
  type: TypeId; size: number; parts: Part[]; pattern: PatternId;
  filler: FillerId; fillerAmount: FillerAmount; green: GreenId; greenAmount: Amount;
  paper: PaperId; paperColor: MaterialId; liner: MaterialId;
  ribbon: RibbonId; ribbonColor: MaterialId; tie: TieId; ribbonSize: RibbonSizeId; boxShape: BoxShapeId; wrapShape: WrapShapeId;
  basketShape: BasketShapeId; weave: WeaveId; handle: HandleId; basketColor: BasketColorId; bowSpot: BowSpotId; lining: LiningId;
  frill: FrillId; vaseShape: VaseShapeId; vaseFinish: VaseFinishId; boxFinish: BoxFinishId;
  extras: ExtraId[]; metal: MetalId; /** How many butterflies, how much glitter, and what the topper says. */ butterflies: number; glitter: GlitterId; topper: TopperId;
  /** The customer’s own words: letters in baby’s breath, printed on a ribbon, and on the card. */
  letters: string; banner: string; note: string;
  seed: number;
};
/** Everything a design without personal touches leaves empty. */
export const plain = { extras: [], metal: 'gold', letters: '', banner: '', note: '', ribbonSize: 'classic', boxShape: 'round', butterflies: 3, glitter: 'all', topper: 'birthday',
  wrapShape: 'pointed', basketShape: 'round', weave: 'willow', handle: 'tall', basketColor: 'natural', bowSpot: 'front', lining: 'none',
  frill: 'none', vaseShape: 'cylinder', vaseFinish: 'clear', boxFinish: 'smooth' } satisfies Partial<Design>;
export const maxParts = 4;
export const partNames = ['Main', 'Second', 'Third', 'Fourth'] as const;

const find = <T extends { id: string }>(list: readonly T[], id: string) => list.find(item => item.id === id);
export const typeOf = (design: Pick<Design, 'type'>) => find(types, design.type)!;
export const flowerOf = (part: Pick<Part, 'flower'>) => find(flowers, part.flower)!;
export const total = (parts: readonly Part[]) => parts.reduce((sum, part) => sum + part.stems, 0);
const nameOf = (list: readonly { id: string; name: string }[], id: string) => find(list, id)!.name;

/** The words a design can carry, and how long each may be. */
export const writing = { letters: 6, banner: 25, note: 200 } as const;
export type WritingId = keyof typeof writing;
/** Paper that comes in one color only. */
export const naturalPapers: readonly PaperId[] = ['kraft', 'film', 'newsprint', 'burlap'];
/** Ties that come in one color only. The first two are cord, so they have no width either. */
export const naturalRibbons: readonly RibbonId[] = ['twine', 'raffia', 'burlap'];
export const cords: readonly RibbonId[] = naturalRibbons.slice(0, 2);
/** Whether there is any paper to fold. */
export const hasPaper = (design: Pick<Design, 'type' | 'paper'>) => typeOf(design).base === 'paper' && design.paper !== 'none' && design.paper !== 'vase';
/** A cone comes to one point, so it only holds a few stems, and a slim wrap has no room for pleats. */
export const wrapShapesFor = (design: Pick<Design, 'type' | 'size' | 'parts'>) => wrapShapes.filter(({ id }) =>
  id === 'cone' ? design.type === 'single' || design.type === 'wrapped' && typeOf(design).sizes[design.size].fill <= 12 && total(design.parts) <= 15 : design.type !== 'single' || id === 'pointed' || id === 'smooth');
/** Wood is cut straight, so it only makes boxes with corners. */
export const boxFinishesFor = ({ boxShape }: Pick<Design, 'boxShape'>) => boxFinishes.filter(({ id }) => id !== 'wood' || boxShape === 'square' || boxShape === 'long');
/** A mason jar is always glass. */
export const vaseFinishesFor = ({ vaseShape }: Pick<Design, 'vaseShape'>) => vaseFinishes.filter(({ id }) => id === 'clear' || vaseShape !== 'jar');
/** Letters need a wide enough bed of flowers. A heart is too narrow for more than one, and a bag has its handles in the way. */
export function lettersFit(design: Pick<Design, 'type' | 'size' | 'boxShape'>) {
  const most = ({ grand: [1, 2, 3, 4, 5, 6], box: [1, 2, 3], basket: [0, 1, 2, 3] } as Partial<Record<TypeId, number[]>>)[design.type]?.[design.size] ?? 0;
  return design.type !== 'box' ? most : design.boxShape === 'bag' ? 0 : design.boxShape === 'heart' ? Math.min(1, most) : most;
}
/** A printed ribbon crosses the flowers, so it needs a full bed of them. */
export const bannerFits = (design: Pick<Design, 'type' | 'size'>) => ['box', 'basket'].includes(typeOf(design).base) || typeOf(design).base === 'paper' && typeOf(design).sizes[design.size].fill >= 12;
/** Keeps only what can be printed: letters of any alphabet, numbers and everyday punctuation, on one line. */
export function cleanWriting(id: WritingId, value: string, limit: number = writing[id]) {
  const text = value.normalize('NFC');
  return id === 'letters' ? [...text.toUpperCase().replaceAll('❤', '♥').replace(/[^A-Z\dÇĞİÖŞÜ♥]/gu, '')].slice(0, limit).join('')
    : [...text.replace(/[^\p{L}\p{N} .,!?&'’“”"()+♥-]/gu, '').replace(/ {2,}/g, ' ').trimStart()].slice(0, limit).join('');
}

/** Lead, supporting and accent flowers, close to the balance florists use. */
const shares = [[1], [.6, .4], [.45, .33, .22], [.31, .26, .23, .20]];

/** Works out how many stems of each flower fill the chosen size. */
export function balance(design: Design): Design {
  const type = typeOf(design);
  const size = Math.min(design.size, type.sizes.length - 1);
  const fill = type.sizes[size].fill;
  // One to five stems are counted one by one, whatever their size.
  const single = type.id === 'single';
  const kept = single ? design.parts.slice(0, fill) : design.parts;
  const parts = kept.map((part, index) => ({
    ...part, stems: Math.max(1, Math.round(fill * shares[kept.length - 1][index] / (single ? 1 : flowerOf(part).fill))),
  }));
  // Small pieces are counted in blooms, so they never end up with more than their size says.
  const most = type.base === 'pin' ? Math.max(fill, parts.length) : type.max;
  while (total(parts) > most) parts.reduce((most, part) => part.stems > most.stems ? part : most).stems--;
  return { ...design, size, parts };
}

/** Keeps a design possible after its type or flowers change. */
export function settle(design: Design): Design {
  const type = typeOf(design);
  const next = { ...design, size: Math.min(design.size, type.sizes.length - 1), extras: design.extras.filter(extra => type.extras.includes(extra)) };
  next.letters = cleanWriting('letters', next.letters, lettersFit(next));
  if (!bannerFits(next)) next.banner = '';
  if (!next.extras.includes('card')) next.note = '';
  if (type.base !== 'box') next.boxShape = 'round';
  if (type.base !== 'box' || !boxFinishesFor(next).some(({ id }) => id === next.boxFinish)) next.boxFinish = plain.boxFinish;
  if (type.base !== 'paper' || !wrapShapesFor(next).some(({ id }) => id === next.wrapShape)) next.wrapShape = plain.wrapShape;
  if (!hasPaper(next) || type.id === 'single') next.frill = plain.frill;
  if (type.base !== 'vase') next.vaseShape = plain.vaseShape;
  if (type.base !== 'vase' || !vaseFinishesFor(next).some(({ id }) => id === next.vaseFinish)) next.vaseFinish = plain.vaseFinish;
  if (type.base !== 'basket') { const { basketShape, weave, handle, basketColor, bowSpot, lining } = plain; Object.assign(next, { basketShape, weave, handle, basketColor, bowSpot, lining }); }
  if (next.handle !== 'tall') next.bowSpot = 'front';
  if (type.base === 'pin' || type.base === 'wrist') { if (next.fillerAmount === '3') next.fillerAmount = '1'; next.ribbonSize = 'classic'; }
  if (!availablePatterns(next).includes(next.pattern)) next.pattern = 'mixed';
  return next;
}

/** Changes the kind of bouquet and refills it to that kind's usual size. */
export const withType = (design: Design, id: TypeId) => settle(balance({ ...design, type: id, size: find(types, id)!.size }));

/** Patterns need at least two flowers to show, and a heart needs enough blooms to draw. */
export const availablePatterns = (design: Design) => design.parts.length < 2 ? ['mixed' as const]
  : typeOf(design).patterns.filter(pattern => pattern !== 'heart' || (total(design.parts) >= 20 && design.parts[1].stems >= 6));

/** Width of the flowers from edge to edge, in whole inches. */
export function widthOf(design: Design) {
  const area = design.parts.reduce((sum, part) => sum + part.stems * (flowerOf(part).width / 2) ** 2, 0);
  // A dome curves away, so it is narrower than the same flowers laid flat.
  const spread = ({ wrapped: .92, grand: .86, round: .86, posy: .86, garden: 1.05, cascade: .84, arm: .9, basket: .92, single: .92, vase: .95 }[design.type as string] ?? 1) * ({ long: 1.5, bag: 1.1 }[design.boxShape as string] ?? 1);
  return Math.max(2, Math.round(2 * Math.sqrt(area / 1.15) * spread + (design.green === 'none' ? 0 : .6)));
}

/**
 * The design as a florist would write it down. Without `words`, the customer’s own writing is left out,
 * so the rest comes only from the lists above and is safe to email to anyone.
 */
export function recipe(design: Design, words = true) {
  const quote = (text: string) => words ? `“${text.trim()}”` : 'As you typed it';
  const type = typeOf(design);
  const amount = (value: FillerAmount) => ({ 1: 'a little', 2: 'plenty', 3: 'around the edge' })[value];
  const lines: { label: string; value: string }[] = [
    { label: 'Type', value: `${type.name}, ${type.sizes[design.size].name.toLowerCase()}` },
    ...design.parts.map((part, index) => {
      const flower = flowerOf(part);
      return { label: `${partNames[index]} flower`, value: `${part.stems} ${colors[part.color].name.toLowerCase()} ${(part.stems === 1 ? flower.name : flower.plural).toLowerCase()}` };
    }),
  ];
  if (design.parts.length > 1) lines.push({ label: 'Arranged', value: nameOf(patterns, design.pattern) });
  if (design.filler !== 'none') lines.push({ label: 'Filler', value: `${nameOf(fillers, design.filler)}, ${amount(design.fillerAmount)}` });
  if (design.green !== 'none') lines.push({ label: 'Greenery', value: `${nameOf(greens, design.green)}, ${amount(design.greenAmount)}` });
  if (type.base === 'paper') {
    const natural = naturalPapers.includes(design.paper);
    const fold = { pointed: '', smooth: ', smooth round edge', fan: ', folded as a layered fan', cone: ', rolled into a cone', pleated: ', pleated all around', ruffled: ', ruffled edge' }[design.wrapShape];
    lines.push({ label: 'Wrap', value: design.paper === 'none' ? 'No paper' : design.paper === 'vase' ? 'Arranged in a glass vase'
      : `${design.paper === 'edged' ? `Paper edged in ${materials[design.ribbonColor].name.toLowerCase()},` : nameOf(papers, design.paper)}${natural ? '' : ` in ${materials[design.paperColor].name.toLowerCase()}`}, ${materials[design.liner].name.toLowerCase()} liner${fold}${design.frill === 'none' ? '' : `, ${nameOf(frills, design.frill).toLowerCase()} inside`}` });
  }
  if (type.base === 'box') lines.push({ label: 'Box', value: `${nameOf(boxShapes, design.boxShape)}, ${design.boxFinish === 'wood' ? 'natural wood' : `${materials[design.paperColor].name.toLowerCase()}${design.boxFinish === 'velvet' ? ' velvet' : ''}`}` });
  if (type.base === 'vase') lines.push({ label: 'Vase', value: `${nameOf(vaseShapes, design.vaseShape)}, ${nameOf(vaseFinishes, design.vaseFinish).toLowerCase()}` });
  if (type.base === 'basket') lines.push({ label: 'Basket', value: `${nameOf(basketShapes, design.basketShape)}, ${basketColors[design.basketColor].name.toLowerCase()} ${nameOf(weaves, design.weave).toLowerCase()}, ${nameOf(handles, design.handle).toLowerCase()}${design.lining === 'none' ? '' : `, ${materials[design.liner].name.toLowerCase()} tissue`}` });
  const width = cords.includes(design.ribbon) || type.base === 'pin' || type.base === 'wrist' ? '' : `${nameOf(ribbonSizes, design.ribbonSize).toLowerCase()} `;
  lines.push({ label: 'Ribbon', value: `${naturalRibbons.includes(design.ribbon) ? 'Natural' : materials[design.ribbonColor].name} ${width}${nameOf(ribbons, design.ribbon).toLowerCase()}, ${nameOf(ties, design.tie).toLowerCase()}${design.bowSpot === 'handle' ? ', on the handle' : ''}` });
  if (design.letters) lines.push({ label: 'Letters', value: words ? `${quote(design.letters)} in baby’s breath` : 'In baby’s breath, as you typed them' });
  if (design.banner) lines.push({ label: 'Printed ribbon', value: quote(design.banner) });
  const named = (id: ExtraId) => {
    const name = nameOf(extras, id).toLowerCase();
    if (id === 'butterflies') return `${design.butterflies} ${design.metal} ${design.butterflies === 1 ? 'butterfly' : name}`;
    if (id === 'topper') return `${design.metal} “${nameOf(toppers, design.topper)}” topper`;
    if (id === 'crown') return `${design.metal} crown`;
    if (id === 'glitter') return `glitter on ${{ all: 'every flower', half: 'half the flowers', some: 'a few flowers' }[design.glitter]}`;
    return name;
  };
  const listed = (ids: readonly ExtraId[]) => { const text = ids.map(named).join(', '); return text[0].toUpperCase() + text.slice(1); };
  const [shown, beside] = [design.extras.filter(id => !alongside.includes(id)), design.extras.filter(id => alongside.includes(id))];
  if (shown.length) lines.push({ label: 'Extras', value: listed(shown) });
  if (beside.length) lines.push({ label: 'Gifts', value: listed(beside) });
  if (design.note) lines.push({ label: 'Card says', value: quote(design.note) });
  return lines;
}

/*
 * The code: 1.type.size.flower_color_stems~….pattern.filler_n.green_n.paper_color_liner.ribbon_color_tie.extras.seed
 * With silver or writing it starts with 2 and adds .metal.letters.banner.note, each word packed so any alphabet fits in an address.
 * With another ribbon size, box shape, number of butterflies, amount of glitter or topper it starts with 3 and adds one more field for those.
 * With another fold of the paper, or any basket but the usual one, it starts with 4 and adds one more field again.
 * With a frill, or any vase or box finish but the usual one, it starts with 5 and adds a last field.
 */
const pack = (text: string) => text ? btoa(String.fromCharCode(...new TextEncoder().encode(text))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') : '-';
function unpack(id: WritingId, code: string) {
  if (code === '-') return '';
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), letter => letter.charCodeAt(0)));
    return text && cleanWriting(id, text) === text && pack(text) === code ? text : undefined;
  } catch { return; }
}
const personal = (design: Design) => design.metal !== plain.metal || !!(design.letters || design.banner || design.note);
const finish = ({ ribbonSize, boxShape, butterflies, glitter, topper }: Pick<Design, 'ribbonSize' | 'boxShape' | 'butterflies' | 'glitter' | 'topper'>) => [ribbonSize, boxShape, butterflies, glitter, topper].join('_');
const holder = ({ wrapShape, basketShape, weave, handle, basketColor, bowSpot, lining }: Pick<Design, 'wrapShape' | 'basketShape' | 'weave' | 'handle' | 'basketColor' | 'bowSpot' | 'lining'>) => [wrapShape, basketShape, weave, handle, basketColor, bowSpot, lining].join('_');
const style = ({ frill, vaseShape, vaseFinish, boxFinish }: Pick<Design, 'frill' | 'vaseShape' | 'vaseFinish' | 'boxFinish'>) => [frill, vaseShape, vaseFinish, boxFinish].join('_');
const version = (design: Design) => style(design) !== style(plain) ? 5 : holder(design) !== holder(plain) ? 4 : finish(design) !== finish(plain) ? 3 : personal(design) ? 2 : 1;

export const encode = (design: Design) => [
  version(design), design.type, design.size, design.parts.map(part => `${part.flower}_${part.color}_${part.stems}`).join('~'), design.pattern,
  `${design.filler}_${design.fillerAmount}`, `${design.green}_${design.greenAmount}`,
  `${design.paper}_${design.paperColor}_${design.liner}`, `${design.ribbon}_${design.ribbonColor}_${design.tie}`,
  design.extras.join('_') || 'none', design.seed,
  ...version(design) > 1 ? [design.metal, pack(design.letters), pack(design.banner), pack(design.note)] : [], ...version(design) > 2 ? [finish(design)] : [], ...version(design) > 3 ? [holder(design)] : [], ...version(design) > 4 ? [style(design)] : [],
].join('.');

/** Reads a code back. Anything that isn't a real, possible design returns undefined. */
export function decode(code: unknown): Design | undefined {
  if (typeof code !== 'string' || code.length > 1200 || !/^[\w.~-]+$/.test(code)) return;
  const fields = code.split('.');
  if (fields.length !== { 1: 11, 2: 15, 3: 16, 4: 17, 5: 18 }[fields[0]]) return;
  const [, typeId, size, partList, pattern, filler, green, wrap, ribbon, extraList, seed, metal = plain.metal, ...words] = fields;
  const [ribbonSize, boxShape, butterflies, glitter, topper, ...e] = (words[3] ?? finish(plain)).split('_');
  const [wrapShape, basketShape, weave, handle, basketColor, bowSpot, lining, ...f] = (words[4] ?? holder(plain)).split('_');
  const [frill, vaseShape, vaseFinish, boxFinish, ...g] = (words[5] ?? style(plain)).split('_');
  const type = find(types, typeId);
  const whole = (value: string, max: number) => /^\d{1,3}$/.test(value) && String(+value) === value && +value <= max ? +value : -1;
  const parts = partList.split('~').map(item => {
    const [id, color, stems, ...rest] = item.split('_');
    const flower = find(flowers, id);
    return !rest.length && flower?.colors.includes(color as ColorId) && whole(stems ?? '', type?.max ?? 0) > 0
      ? { flower: flower.id, color: color as ColorId, stems: +stems } : undefined;
  });
  if (!type || !type.sizes[whole(size, 9)] || whole(seed, 999) < 0 || parts.length > maxParts || parts.some(part => !part)) return;
  const [fillerId, fillerAmount, ...a] = filler.split('_');
  const [greenId, greenAmount, ...b] = green.split('_');
  const [paper, paperColor, liner, ...c] = wrap.split('_');
  const [ribbonId, ribbonColor, tie, ...d] = ribbon.split('_');
  const extraIds = extraList === 'none' ? [] : extraList.split('_');
  if (a.length || b.length || c.length || d.length || e.length || f.length || g.length || !find(fillers, fillerId) || !find(fillerAmounts, fillerAmount) || !find(greens, greenId) || !find(amounts, greenAmount)
    || !find(papers, paper) || !Object.hasOwn(materials, paperColor) || !Object.hasOwn(materials, liner ?? '')
    || !find(ribbonSizes, ribbonSize) || !find(boxShapes, boxShape) || whole(butterflies ?? '', mostButterflies) < 1 || !find(glitters, glitter) || !find(toppers, topper)
    || !find(wrapShapes, wrapShape) || !find(basketShapes, basketShape) || !find(weaves, weave) || !find(handles, handle) || !Object.hasOwn(basketColors, basketColor ?? '') || !find(bowSpots, bowSpot) || !find(linings, lining)
    || bowSpot === 'handle' && handle !== 'tall'
    || !find(frills, frill) || !find(vaseShapes, vaseShape) || !find(vaseFinishes, vaseFinish) || !find(boxFinishes, boxFinish)
    || !find(ribbons, ribbonId) || !Object.hasOwn(materials, ribbonColor) || !find(ties, tie)
    || new Set(extraIds).size !== extraIds.length || extraIds.some(id => !type.extras.includes(id as ExtraId))) return;
  const [letters, banner, note] = words.length ? (['letters', 'banner', 'note'] as const).map((id, i) => unpack(id, words[i])) : ['', '', ''];
  if (!find(metals, metal) || letters === undefined || banner === undefined || note === undefined) return;
  const design = {
    type: type.id, size: +size, parts, pattern, filler: fillerId, fillerAmount, green: greenId, greenAmount,
    paper, paperColor, liner, ribbon: ribbonId, ribbonColor, tie, ribbonSize, boxShape, wrapShape, basketShape, weave, handle, basketColor, bowSpot, lining,
    frill, vaseShape, vaseFinish, boxFinish, extras: extraIds, metal, butterflies: +butterflies, glitter, topper, letters, banner, note, seed: +seed,
  } as Design;
  if ([...letters].length > lettersFit(design) || banner && !bannerFits(design) || note && !extraIds.includes('card')) return;
  // Choices that came later are only read back where they are possible.
  const settled = settle(design);
  if (settled.frill !== frill || settled.vaseShape !== vaseShape || settled.vaseFinish !== vaseFinish || settled.boxFinish !== boxFinish || !['pointed', 'smooth'].includes(wrapShape) && settled.wrapShape !== wrapShape) return;
  return total(design.parts) <= type.max && availablePatterns(design).includes(design.pattern) ? design : undefined;
}

/** Finished designs to start from. Each one works on every type of bouquet. */
type Personal = keyof typeof plain;
export type Look = Omit<Design, 'type' | 'size' | 'seed' | 'parts' | Personal> & { parts: readonly (readonly [FlowerId, ColorId])[] };
const look = (name: string, parts: Look['parts'], rest: Partial<Omit<Look, 'parts'>>) => ({
  name, look: { pattern: 'mixed', filler: 'none', fillerAmount: '1', green: 'none', greenAmount: '1', paper: 'matte', paperColor: 'ivory', liner: 'white', ribbon: 'satin', ribbonColor: 'merlot', tie: 'bow', parts, ...rest } as Look,
});
export const looks = [
  look('Garden Blush', [['garden-rose', 'blush'], ['ranunculus', 'burgundy'], ['spray-rose', 'cream']], { filler: 'waxflower', green: 'eucalyptus', greenAmount: '2', paperColor: 'blush', tie: 'tails' }),
  look('Red Roses', [['rose', 'red']], { paperColor: 'black', liner: 'black', ribbon: 'satin', ribbonColor: 'red' }),
  look('All White', [['rose', 'white'], ['lisianthus', 'white'], ['hydrangea', 'white']], { filler: 'babys-breath', green: 'olive', paperColor: 'white', ribbonColor: 'ivory', tie: 'tails' }),
  look('Peony Season', [['peony', 'pink'], ['peony', 'blush'], ['ranunculus', 'white']], { green: 'ruscus', paperColor: 'white', liner: 'blush', ribbonColor: 'rose' }),
  look('Sunny Day', [['sunflower', 'yellow'], ['rose', 'orange'], ['gerbera', 'cream']], { filler: 'waxflower', green: 'fern', paper: 'kraft', liner: 'white', ribbon: 'twine' }),
  look('Lavender Evening', [['lisianthus', 'purple'], ['rose', 'lavender'], ['hydrangea', 'blue']], { filler: 'limonium', green: 'dusty-miller', paperColor: 'lavender', ribbon: 'organza', ribbonColor: 'white' }),
  look('Tulip Bunch', [['tulip', 'pink'], ['tulip', 'white']], { paper: 'tissue', paperColor: 'white', liner: 'blush', ribbonColor: 'blush' }),
  look('Orchid and Calla', [['calla', 'white'], ['orchid', 'white'], ['rose', 'cream']], { green: 'ruscus', paperColor: 'sage', liner: 'ivory', ribbonColor: 'ivory', tie: 'tails' }),
  look('Four Roses', [['rose', 'fuchsia'], ['rose', 'pink'], ['rose', 'white'], ['rose', 'red']], { paper: 'gilded', paperColor: 'white', liner: 'white', ribbonColor: 'white' }),
  look('Red with a Heart', [['rose', 'red'], ['rose', 'white']], { pattern: 'heart', paper: 'gilded', paperColor: 'black', liner: 'black', ribbonColor: 'gold' }),
  look('Roses and Sunflowers', [['rose', 'red'], ['sunflower', 'yellow']], { paperColor: 'black', liner: 'black', ribbonColor: 'black' }),
  look('Roses and Lilies', [['rose', 'pink'], ['rose', 'white'], ['lily', 'fuchsia']], { green: 'ruscus', paperColor: 'white', ribbonColor: 'white' }),
  look('Navy and Ivory', [['rose', 'navy'], ['rose', 'cream']], { paper: 'edged', paperColor: 'white', liner: 'white', ribbonColor: 'navy' }),
  look('Black and Gold', [['rose', 'black'], ['rose', 'gold']], { paper: 'gilded', paperColor: 'black', liner: 'black', ribbonColor: 'gold' }),
];

const sign = (name: string, dates: string, parts: Look['parts'], paperColor: MaterialId, ribbonColor: MaterialId, rest: Partial<Omit<Look, 'parts'>> = {}) => ({ dates, ...look(name, parts, { paperColor, ribbonColor, ...rest }) });
/** A bouquet for each star sign, in colors people often give it. */
export const signs = [
  sign('Aries', 'March 21 to April 19', [['rose', 'red'], ['ranunculus', 'coral']], 'ivory', 'red'),
  sign('Taurus', 'April 20 to May 20', [['garden-rose', 'pink'], ['rose', 'cream']], 'blush', 'rose', { green: 'eucalyptus' }),
  sign('Gemini', 'May 21 to June 20', [['rose', 'yellow'], ['rose', 'white']], 'white', 'gold', { filler: 'waxflower' }),
  sign('Cancer', 'June 21 to July 22', [['rose', 'white'], ['hydrangea', 'white'], ['rose', 'blush']], 'ivory', 'champagne', { green: 'dusty-miller' }),
  sign('Leo', 'July 23 to August 22', [['rose', 'orange'], ['sunflower', 'yellow'], ['rose', 'yellow']], 'ivory', 'gold', { paper: 'gilded' }),
  sign('Virgo', 'August 23 to September 22', [['rose', 'cream'], ['lisianthus', 'white']], 'sage', 'ivory', { green: 'olive', greenAmount: '2' }),
  sign('Libra', 'September 23 to October 22', [['rose', 'pink'], ['rose', 'blush'], ['rose', 'white']], 'ivory', 'rose', { paper: 'edged' }),
  sign('Scorpio', 'October 23 to November 21', [['rose', 'burgundy'], ['rose', 'black'], ['rose', 'red']], 'black', 'merlot', { liner: 'black' }),
  sign('Sagittarius', 'November 22 to December 21', [['rose', 'purple'], ['rose', 'orange']], 'purple', 'gold'),
  sign('Capricorn', 'December 22 to January 19', [['rose', 'burgundy'], ['rose', 'cream']], 'ivory', 'merlot', { paper: 'edged' }),
  sign('Aquarius', 'January 20 to February 18', [['rose', 'blue'], ['rose', 'lavender'], ['rose', 'white']], 'white', 'navy', { paper: 'edged' }),
  sign('Pisces', 'February 19 to March 20', [['rose', 'lavender'], ['hydrangea', 'blue'], ['rose', 'white']], 'lavender', 'lavender', { ribbon: 'organza' }),
];

type Start = Pick<Design, 'type' | 'size' | 'seed'> & Partial<Pick<Design, Personal>>;
/** Dresses a bouquet in a look, and keeps everything personal the customer already added. */
export const dress = (design: Start, { parts, ...rest }: Look): Design =>
  settle(balance({ ...plain, ...design, ...rest, parts: parts.map(([flower, color]) => ({ flower, color, stems: 1 })) }));
export const applyLook = (design: Start, index: number) => dress(design, looks[index].look);
/** Some looks draw a pattern, so they need a bouquet big enough to show it. */
export const lookFits = (design: Start, index: number) => applyLook(design, index).pattern === looks[index].look.pattern;
export const firstDesign = applyLook({ type: 'wrapped', size: 2, seed: 4 }, 0);
