/** Colors a gray photo by looking up each brightness in a ramp of that color’s real tones. */

const linear = (value: number) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
const gamma = (value: number) => 255 * Math.min(1, Math.max(0, value <= .0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - .055));
type Triple = [number, number, number];

// Mixed in OKLab, so steps between two colors stay even and never turn gray.
function toLab(hex: string): Triple {
  const [r, g, b] = [1, 3, 5].map(at => linear(parseInt(hex.slice(at, at + 2), 16) / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function toRgb([L, a, b]: Triple): Triple {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [gamma(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gamma(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gamma(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)];
}

/** `stops` go from the darkest fold to the brightest edge: [brightness 0 to 1, color]. */
function ramp(stops: readonly (readonly [number, string])[]) {
  const table = new Uint8ClampedArray(768);
  const labs = stops.map(([at, color]) => [at, toLab(color)] as const);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const next = Math.max(1, labs.findIndex(([at]) => at >= t));
    const [[from, low], [to, high]] = [labs[next - 1], labs[next]];
    const mix = Math.min(1, Math.max(0, (t - from) / (to - from)));
    table.set(toRgb(low.map((value, c) => value + (high[c] - value) * mix) as Triple), i * 3);
  }
  return table;
}

/** Colors a flower from its four tones: light, base, shade, deep. */
export const petals = ([light, base, shade, deep]: readonly string[]) => {
  const [L, a, b] = toLab(deep);
  const hex = toRgb([L * .62, a * .8, b * .8]).map(value => Math.round(value).toString(16).padStart(2, '0')).join('');
  return ramp([[0, `#${hex}`], [.16, deep], [.42, shade], [.7, base], [1, light]]);
};
