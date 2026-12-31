import heroes from '../content/heroes.json' with { type: 'json' };

/** The shop's date, as a count of days. A new one starts at midnight in Maryland. */
export function shopDay(now = new Date()) {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** Shuffles the numbers below `count`, always the same way for the same round. */
function shuffled(count: number, round: number) {
  let seed = round * 2_654_435_761 >>> 0;
  const next = () => {
    seed = seed + 0x6d2b79f5 >>> 0;
    let mixed = Math.imul(seed ^ seed >>> 15, seed | 1);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
    return ((mixed ^ mixed >>> 14) >>> 0) / 4_294_967_296;
  };
  const order = Array.from({ length: count }, (_, index) => index);
  for (let i = count - 1; i > 0; i--) {
    const other = Math.floor(next() * (i + 1));
    [order[i], order[other]] = [order[other], order[i]];
  }
  return order;
}

/**
 * How many at the start of `heroes.json` are the flowers people like best. Roses, tulips and lilies led both large surveys
 * found in 2026: Utah State University (607 people in six states) and YouGov (1,874 adults, on what they planned to grow).
 */
export const favorites = 3;

/** Which favorite the home page opens with. Each gets one day before any comes back, and never two days in a row. */
export function pickFor(day: number, count = favorites) {
  const round = Math.floor(day / count);
  const order = shuffled(count, round);
  // Only the first two trade places, so the last of every round is what `shuffled` says it is.
  if (count > 2 && order[0] === shuffled(count, round - 1)[count - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order[day - round * count];
}

/** The order they take turns in: the one the page opened with, the other favorites, then everything else. */
export const turnsFrom = (first: number) => heroes.map((_, index) => index < favorites ? (first + index) % favorites : index);

/** The build makes one home page for each opening bouquet, here. The Worker serves the day's at the plain address. */
export const startPath = (index: number) => `/start/${heroes[index].id}`;
