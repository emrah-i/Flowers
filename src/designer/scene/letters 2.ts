/** The capital letters and numbers florists spell out in baby’s breath, as pen strokes on a grid 4 wide and 6 tall. */
const strokes: Record<string, string> = {
  A: '06 20 46,14 34', B: '03 33 42 41 30 00 06 36 45 44 33', C: '41 30 10 01 05 16 36 45', D: '00 06 26 45 41 20 00', E: '40 00 06 46,03 33', F: '40 00 06,03 33',
  G: '41 30 10 01 05 16 36 45 43 23', H: '00 06,40 46,03 43', I: '20 26', J: '30 35 26 16 05', K: '00 06,40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40',
  O: '10 01 05 16 36 45 41 30 10', P: '06 00 30 41 42 33 03', Q: '10 01 05 16 36 45 41 30 10,24 46', R: '06 00 30 41 42 33 03,23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05',
  T: '00 40,20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 22 36 40', X: '00 46,40 06', Y: '00 23 40,23 26', Z: '00 40 06 46',
  0: '10 01 05 16 36 45 41 30 10', 1: '11 20 26', 2: '01 10 30 41 42 06 46', 3: '01 10 30 41 42 33 23,33 44 45 36 16 05', 4: '36 30 04 44', 5: '40 00 02 32 43 45 36 16 05',
  6: '30 10 01 05 16 36 45 44 33 13 04', 7: '00 40 16', 8: '10 01 02 13 33 42 41 30 10,13 04 05 16 36 45 44 33', 9: '42 33 13 02 01 10 30 41 45 36 16', '♥': '26 03 01 10 21 30 41 43 26',
};
/** Turkish letters are a plain letter plus a mark. */
const marked: Record<string, readonly [string, readonly (readonly [number, number])[][]]> = {
  Ç: ['C', [[[2, 6.4], [2.3, 7.3]]]], Ş: ['S', [[[2, 6.4], [2.3, 7.3]]]], Ğ: ['G', [[[1, -1.7], [2, -1.2], [3, -1.7]]]], İ: ['I', [[[2, -1.4]]]], Ö: ['O', [[[1.1, -1.4]], [[2.9, -1.4]]]], Ü: ['U', [[[1.1, -1.4]], [[2.9, -1.4]]]],
};
const slim: Record<string, number> = { I: 1, İ: 1, 1: 2 };

/** Evenly spaced points along a word. The word is one unit tall, with its middle at zero. `step` is how far apart the points are. */
export function spell(word: string, step: number) {
  const points: { x: number; y: number }[] = [];
  let from = 0;
  for (const letter of word) {
    const [plain, marks] = marked[letter] ?? [letter, []];
    const wide = slim[letter] ?? 4;
    const lines = [...(strokes[plain] ?? '').split(',').filter(Boolean).map(line => line.split(' ').map(point => [+point[0], +point[1]] as const)), ...marks];
    for (const line of lines) {
      const put = (x: number, y: number) => {
        const spot = { x: (from + x - (4 - wide) / 2) / 6, y: y / 6 - .5 };
        if (points.every(other => Math.hypot(other.x - spot.x, other.y - spot.y) > step * .55)) points.push(spot);
      };
      put(...line[0] as [number, number]);
      for (let i = 1; i < line.length; i++) {
        const [[a, b], [c, d]] = [line[i - 1], line[i]];
        const count = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 6 / step));
        for (let k = 1; k <= count; k++) put(a + (c - a) * k / count, b + (d - b) * k / count);
      }
    }
    from += wide + 1.7;
  }
  const width = (from - 1.7) / 6;
  return { points: points.map(({ x, y }) => ({ x: x - width / 2, y })), width };
}
