/**
 * Draws the bouquet the way a studio photo is lit: many soft lights, each with its own real shadows, averaged into one picture.
 * Nothing here knows about flowers. It only knows shapes, surfaces and light.
 */
import { add, cross, flat, look, multiply, perspective, sides, unit, type Matrix, type Vec } from './math';
import type { Hollow } from './girth';

export type Shape = { position: Float32Array; normal: Float32Array; uv: Float32Array; index: Uint16Array | Uint32Array };
/** How a surface takes the light. Colors are 0 to 1 in linear light. */
export type Surface = {
  /** `petal` colors a gray photo, `photo` uses one as it is, `paper`, `ribbon` and `plain` use `color`. `wicker` is `color` with `inside` in its grain. */
  kind: 'petal' | 'photo' | 'paper' | 'ribbon' | 'plain' | 'wicker';
  image?: WebGLTexture; color?: Vec; inside?: Vec; edge?: { color: Vec; width: number };
  /** 0 is a mirror, 1 is chalk. */
  rough?: number; shine?: number; metal?: boolean;
  /** How much light passes through, and how deep it reaches, in inches. */
  through?: number; depth?: number; solid?: number; shadow?: boolean;
  /** How crinkled it is, how big the crinkles are, and lines woven across it, per inch. */ grain?: number; scale?: number; ribs?: number;
  /** Words printed on it: half its size, then the size of the words, in inches. `cut` leaves only the words. */
  print?: { size: readonly [number, number]; words: readonly [number, number]; ink: Vec; cut?: boolean };
  /** Tweed: stitched checks of another color, this many inches apart. */ check?: { color: Vec; size: number };
  /** What a cloth or paper is made of, or printed with. `size` is how big the pattern is, in inches; for a lace ribbon, its width. */ weft?: { kind: Weft; color?: Vec; size: number };
  /** Clear in the middle, bright at the rim. */ glass?: boolean;
  /** Gives off light of its own. */ glow?: number;
  /** Only a soft glow in the air, brightest in the middle. */ halo?: number;
  /** May hang over the rim that holds everything else in. */ over?: boolean;
  /** The paper roll behind everything. It turns to stay behind. */ backdrop?: boolean;
  /** A flat piece of the table, half this wide. Never seen: the finished shadow is kept on it, for while the bouquet is being turned. */ floor?: number;
};
/** `frayed` has no pattern, only a soft, torn edge. */
export type Weft = 'dots' | 'news' | 'burlap' | 'lace' | 'wood' | 'frayed';
const wefts: readonly Weft[] = ['dots', 'news', 'burlap', 'lace', 'wood', 'frayed'];
export type Model = { shape: Shape; surface: Surface; /** Twelve numbers of placement and four of look for every copy. */ copies: Float32Array };
export type Camera = { from: Vec; to: Vec; up: Vec; /** Half the height of the view, one inch away. */ height: number; blur?: number; /** How far the camera has walked around, clockwise from the front. The lights stay where they are, so shadows never slide. */ turn?: number };
export type Scene = { models: Model[]; camera: Camera; center: Vec; reach: number; /** Keeps petals and leaves inside a paper cone or a box: height of the tie, half its width, how fast it opens, and its top. */ within?: readonly [number, number, number, number]; /** Where each flower meets its neighbors: eight planes a flower, four numbers each. The first row is empty. */ crowd?: Float32Array; /** The inside of the paper, so no petal comes through it. */ hollow?: Hollow };
/** A flower’s color and its row in `crowd` share one number. */
export const rowSize = 64;
export const neighbors = 8;

const kinds = ['petal', 'photo', 'paper', 'ribbon', 'plain', 'wicker'];
const batch = 4;
export const passes = 28;
/** How many passes keep their shadows, to be used again in every frame while the bouquet is being turned. */
export const heldPasses = 5;
const shadowSize = 1024;
const floorSize = 768;

const vertex = `#version 300 es
layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec2 uv;
layout(location=3) in vec4 rowX; layout(location=4) in vec4 rowY; layout(location=5) in vec4 rowZ; layout(location=6) in vec4 look;
uniform mat4 view; uniform highp sampler2D crowd; uniform int crowded;
invariant gl_Position;
out vec3 world; out vec3 facing; out vec2 at; flat out vec4 tone;
void main() {
  vec4 p = vec4(position, 1.);
  world = vec3(dot(rowX, p), dot(rowY, p), dot(rowZ, p));
  facing = vec3(dot(rowX.xyz, normal), dot(rowY.xyz, normal), dot(rowZ.xyz, normal));
  at = uv; tone = look;
  int row = int(look.x) / ${rowSize};
  tone.x -= float(row * ${rowSize});
  // Petals press against the flower next door instead of going through it.
  if (crowded > 0 && row > 0) for (int i = 0; i < ${neighbors}; i++) {
    vec4 wall = texelFetch(crowd, ivec2(i, row), 0);
    if (wall.xyz == vec3(0.)) break;
    // Petals are never cut straight, so the line between two flowers ripples, and their tips just overlap.
    float past = dot(world, wall.xyz) - wall.w;
    float most = .45 + .55 * sin(dot(world, vec3(5.1, 3.3, 4.3)) + float(row));
    if (past > -1.) world -= wall.xyz / dot(wall.xyz, wall.xyz) * (past - most + (1. + most) * exp(-(past + 1.) / (1. + most)));
  }
  gl_Position = view * vec4(world, 1.);
}`;

/** Clear and sheer things let some of the light through as fine dots. Sheer ribbon has a solid woven edge. */
/** Flowers stay inside whatever holds them. */
const inside = `if (kind == 0 && world.y < within.w && length(world.xz) > within.y + max(0., world.y - within.x) * within.z) discard;
  if (kind == 0 && hollowed.y > 0.) {
    // Below the ribbon, nothing is wider than the waist.
    float row = max(0., (world.y - hollowed.x) / hollowed.y);
    if (row < 1. && length(world.xz) > textureLod(hollow, vec2(atan(world.x, world.z) / 6.2831853, row), 0.).r - .03) discard;
  }`;
const sheer = `float cover = kind == 3 ? mix(1., solid, smoothstep(.03, .07, at.x)) : solid;
  float motif = 1.;
  if (weft == 3) {
    // Burlap: thick, uneven threads with small holes between them, until they are too fine to see.
    vec2 p = at / weftSize; vec2 f = abs(fract(p) - .5);
    float lot = fract(sin(floor(p.x) * 12.9 + floor(p.y) * 78.2) * 43758.5);
    float hole = smoothstep(.30 + lot * .16, .42 + lot * .16, min(f.x, f.y));
    cover = mix(1. - hole, .95, smoothstep(.3, .8, max(fwidth(p.x), fwidth(p.y))));
  } else if (weft == 4) {
    // Lace: flowers and small leaves joined by a fine net. On a ribbon they run along the middle, and the edge is scalloped.
    vec2 p = kind == 3 ? vec2((weftSize * .5 - at.x) / weftSize, at.y / weftSize) : at / weftSize;
    vec2 cell = kind == 3 ? vec2(p.x, fract(p.y) - .5) : vec2(fract(p.x + .5 * mod(floor(p.y), 2.)) - .5, fract(p.y) - .5);
    float far = length(cell); float turn = atan(cell.y, cell.x);
    float bloom = 1. - smoothstep(-.02, .02, far - .30 * (.72 + .28 * cos(turn * 6.)));
    float eye_ = smoothstep(.035, .055, far) * (1. - .8 * (1. - smoothstep(.015, .035, abs(far - .15))) * step(.2, cos(turn * 6.)));
    vec2 q = abs(cell) - vec2(.5, .5); float leaf_ = 1. - smoothstep(-.02, .02, length(q * vec2(1., 1.9)) - .17);
    vec2 n = fract(mat2(.707, .707, -.707, .707) * p * (kind == 3 ? 9. : 13.)) - .5;
    float net = smoothstep(.34, .42, max(abs(n.x), abs(n.y)));
    net = mix(net, .30, smoothstep(.2, .6, fwidth(p.x * 13.) + fwidth(p.y * 13.)));
    motif = max(bloom * eye_, leaf_);
    cover = max(motif, net * .9);
    if (kind == 3) {
      float scallop = .10 * abs(sin(p.y * 9.4248)) * weftSize;
      if (at.x < .10 * weftSize - scallop) discard;
      cover = max(cover, 1. - smoothstep(.02, .035, abs(at.x - .11 * weftSize + scallop)));
    }
  } else if (weft == 6) {
    // Torn cloth: loose threads along a soft edge.
    float thread = floor(at.y * 46.); float loose = fract(sin(thread * 91.7) * 43758.5);
    if (at.x < .085 * loose * loose + .012 * sin(at.y * 5.)) discard;
    cover = solid;
  }
  if (glass > .5) cover = mix(solid, 1., pow(1. - abs(dot(normalize(facing), normalize(eye - world))), 3.5) * .85);
  float ink = 0.;
  if (print.x > 0.) {
    vec2 word = vec2(at.x / print.z + .5, .5 - at.y / print.w);
    ink = texture(image, clamp(word, .002, .998)).r * step(abs(word.x - .5), .5) * step(abs(word.y - .5), .5);
  }
  // The back of a card is blank.
  if (cut < .5 && dot(facing, eye - world) < 0.) ink = 0.;
  if (cut > .5 && ink < .5) discard;
  if (cover < 1. && fract(fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) + seed) > cover) discard;`;
const shadowFragment = `#version 300 es
precision highp float;
in vec3 world; in vec3 facing; in vec2 at; uniform sampler2D image; uniform vec3 eye; uniform vec4 print; uniform float cut; uniform float glass; uniform int kind; uniform float solid; uniform float seed; uniform vec4 within; uniform sampler2D hollow; uniform vec2 hollowed; uniform int weft; uniform float weftSize;
void main() {
  ${inside}
  ${sheer} }`;

const fragment = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec3 world; in vec3 facing; in vec2 at; flat in vec4 tone;
uniform int kind; uniform sampler2D image; uniform sampler2D ramps; uniform sampler2D noise; uniform sampler2DArray shadows; uniform float layer; uniform sampler2D table; uniform float tableWide; uniform vec3 tableGain; uniform vec3 tableOpen;
uniform mat4 lamps[${batch}]; uniform vec3 toLamp[${batch}]; uniform vec3 power[${batch}]; uniform float span;
uniform vec4 print; uniform float cut; uniform float glass; uniform float glow; uniform float halo; uniform vec3 inked; uniform vec3 eye; uniform vec3 color; uniform vec3 inside; uniform vec4 edge; uniform float rough; uniform float shine; uniform float metal;
uniform float through; uniform float depth; uniform float solid; uniform float grain; uniform float seed; uniform float scale; uniform float ribs; uniform vec4 within; uniform sampler2D hollow; uniform vec2 hollowed; uniform vec4 check; uniform int weft; uniform float weftSize; uniform vec3 weftInk;
out vec4 result;

vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }

void main() {
  if (halo > 0.) { result = vec4(color * halo * pow(abs(dot(normalize(facing), normalize(eye - world))), 5.), 0.); return; }
  ${inside}
  ${sheer}
  vec3 N = normalize(facing);
  vec3 V = normalize(eye - world);
  bool front = dot(N, V) > 0.;
  if (!front) N = -N;
  vec3 base = color; float gloss = shine; float r = rough; float pass = through;
  if (kind == 0) {
    // The two halves of the picture must not run into each other along a petal's edge.
    float inset = clamp(.75 * max(length(dFdx(at)), length(dFdy(at))), .002, .05);
    vec2 half_ = vec2(at.x, clamp(at.y, inset, 1. - inset) * .5);
    vec4 photo = vec4(texture(image, half_).rgb, texture(image, half_ + vec2(0., .5)).r);
    base = mix(linear(photo.rgb), texture(ramps, vec2(clamp(photo.g * tone.y, .002, .998), (tone.x + .5) / float(textureSize(ramps, 0).y))).rgb, photo.a) * tone.z;
  } else if (kind == 1) base = linear(texture(image, at * vec2(1., .5)).rgb) * tone.xyz;
  else if (kind == 2) {
    base = front ? color : inside;
    // Paper and ribbon carry their distance from the edge along with them.
    float line = smoothstep(edge.w - .015, edge.w + .015, print.x > 0. ? min(print.x - abs(at.x), print.y - abs(at.y)) : at.y);
    base = mix(edge.rgb, base, line); gloss = mix(1., gloss, line); r = mix(.3, r, line);
  }
  if (check.w > 0.) {
    // Tweed: nubby threads, crossed by pairs of thick stitches, with faint broken threads between them.
    vec2 fine = fwidth(at);
    vec2 nub = at * 13.;
    float close = 1. - smoothstep(.25, .8, max(fwidth(nub.x), fwidth(nub.y)));
    float thread = sin(nub.x * 6.283) * sin(nub.y * 6.283 + floor(nub.x * 2.) * 1.3);
    base *= .90 + .16 * texture(noise, at * .8).z + .12 * thread * close;
    vec2 loose = (texture(noise, at * .37).xy - .5) * .05;
    vec2 near = (fract((at + loose) / check.w) - .5) * check.w;
    vec2 blur = max(vec2(.012), fine);
    // Two rows of dashes each way, half a stitch apart.
    vec2 row = 1. - smoothstep(vec2(.040) - blur * .5, vec2(.040) + blur, abs(abs(near) - .075));
    vec2 step_ = at.yx / .21 + step(near, vec2(0.)) * .5;
    vec2 dash = 1. - smoothstep(vec2(.34), vec2(.34) + max(vec2(.06), fine.yx / .21), abs(fract(step_) - .5));
    // From far away the stitches blend into a line.
    dash = mix(dash, vec2(.68), smoothstep(.25, .8, fine.yx / .21));
    vec2 between = abs(fract(at / check.w * 3.) - .5) * check.w / 3.;
    vec2 faint = (1. - smoothstep(vec2(.006), vec2(.006) + blur, between)) * smoothstep(.50, .62, vec2(texture(noise, at.yx * vec2(.9, .13)).z, texture(noise, at.xy * vec2(.9, .13) + .4).z));
    float mark = max(max(row.x * dash.x, row.y * dash.y), max(faint.x, faint.y) * .5);
    base = mix(base, check.rgb, mark * .94);
  } else if (kind == 5) {
    // Every strand has its own shade, with streaks along its length.
    float strand = floor(at.x + .001);
    float lot = fract(sin(strand * 12.9898) * 43758.5453);
    float streak = texture(noise, vec2(at.x * .9 + lot, at.y * .035 + lot * 7.)).z;
    float patch_ = texture(noise, vec2(at.y * .11 + lot * 3., lot)).z;
    base = mix(color, inside, clamp(smoothstep(.42, .95, streak) * .75 + smoothstep(.55, .9, patch_) * .35, 0., 1.)) * (.86 + .24 * lot);
  }
  if (weft == 1) {
    // Dots in staggered rows.
    vec2 p = at / weftSize; p.x += .5 * mod(floor(p.y), 2.);
    float far = length(fract(p) - .5); float soft = max(fwidth(at.x), fwidth(at.y)) / weftSize + .01;
    base = mix(weftInk, base, smoothstep(.20 - soft, .20 + soft, far));
  } else if (weft == 2) {
    // A page of newsprint: columns of small words under headlines, too small to read.
    vec2 p = at / weftSize; float column = floor(p.x / 2.1); float x = fract(p.x / 2.1) * 2.1;
    float shift = fract(sin(column * 47.3) * 437.5) * 3.; float block = floor((p.y + shift) / 3.2); float y = fract((p.y + shift) / 3.2) * 3.2;
    bool head = y > 2.78; float high = head ? .20 : .125;
    float row = floor(y / high); float line = fract(y / high) - .5;
    float letter = head ? .095 : .052; float spot_ = floor(x / letter);
    float lot = fract(sin(spot_ * 12.98 + row * 78.23 + block * 39.4 + column * 11.7) * 43758.5);
    float ends = head ? 1.75 : 1.88 - .5 * step(.86, fract(sin(row * 7.7 + block * 3.1 + column) * 437.5));
    float word = step(.15, lot) * step(.08, x) * step(x, ends);
    float inside_ = smoothstep(.36, .30, abs(line)) * (head ? step(.2, fract(x / letter)) * max(step(fract(x / letter), .45), step(.45, fract(lot * 13. + floor(line * 5.) * .37))) : .55 + .45 * step(.5, fract(lot * 7.)));
    vec2 fine = fwidth(p) / vec2(letter, high);
    base = mix(base, weftInk, mix(word * inside_, .36 * word, smoothstep(.35, 1., max(fine.x, fine.y))) * (head ? .88 : .72));
  } else if (weft == 3) {
    // Each thread goes over one and under the next.
    vec2 p = at / weftSize; vec2 f = fract(p) - .5; float over = mod(floor(p.x) + floor(p.y), 2.);
    float close = 1. - smoothstep(.25, .8, max(fwidth(p.x), fwidth(p.y)));
    float round_ = over > .5 ? cos(f.x * 2.6) * (.82 + .18 * cos(f.y * 6.283)) : cos(f.y * 2.6) * (.82 + .18 * cos(f.x * 6.283));
    base *= mix(.86, .52 + .52 * round_, close) * (.80 + .36 * texture(noise, over > .5 ? vec2(floor(p.x) * .137, at.y * .05) : vec2(floor(p.y) * .173, at.x * .05)).z);
  } else if (weft == 4) base *= mix(.90, 1., motif);
  else if (weft == 5) {
    // Planks with a long, wavy grain.
    float plank = floor(world.y / weftSize); float in_ = fract(world.y / weftSize) * weftSize; float lot = fract(sin(plank * 12.98 + 4.) * 437.5);
    float wave = texture(noise, vec2(at.x * .012 + lot, in_ * .05 + lot * 3.)).x;
    float ring = .5 + .5 * sin((in_ * 2.4 + wave * 7. + lot * 6.) * 6.283);
    float streak = texture(noise, vec2(at.x * .018 + lot * 5., world.y * 1.1)).z;
    base = mix(base, weftInk, clamp(ring * .30 + smoothstep(.45, .85, streak) * .55, 0., 1.)) * (.88 + .22 * lot);
    base *= .30 + .70 * smoothstep(.0, .045, min(in_, weftSize - in_));
  }
  // How far this point is from the edge of the cloth or paper, and how far along.
  vec2 cloth = print.x > 0. ? vec2(min(print.x - abs(at.x), print.y - abs(at.y)), at.x) : at;
  if (kind == 3 && weft == 0) {
    // Woven cloth: a fine line inside each edge, and threads you only notice up close.
    float line = (cloth.x - .06) / .022;
    base *= 1. - .20 * exp(-line * line);
    float threads = cloth.y * 34.;
    base *= 1. + .07 * (abs(fract(threads) - .5) * 4. - 1.) * (1. - smoothstep(.25, .6, fwidth(threads)));
  }
  if (ribs > 0.) base *= .90 + .14 * sin(cloth.y * ribs);
  if (cut < .5) { base = mix(base, inked, ink); }
  if (grain > 0.) {
    // The same wrinkles from the front, the side and above, blended by which way the surface faces.
    vec3 w = pow(abs(N), vec3(3.)); w /= w.x + w.y + w.z; vec3 p = world * scale;
    vec3 n = (texture(noise, p.zy).xyz * w.x + texture(noise, p.xz + .37).xyz * w.y + texture(noise, p.xy + .71).xyz * w.z) * 2. - 1.;
    vec3 x = normalize(cross(N, vec3(.31, .2, .93))); vec3 y = cross(N, x);
    N = normalize(N + (x * n.x + y * n.y) * grain);
    base *= 1. + n.z * grain * .22;
  }
  vec3 light = vec3(0.); vec3 glints = vec3(0.); vec3 around = vec3(0.);
  vec3 stain = base / max(max(base.r, max(base.g, base.b)), .001);
  float a = r * r;
  for (int i = 0; i < ${batch}; i++) {
    vec3 L = toLamp[i];
    float nl = dot(N, L);
    vec3 q = (lamps[i] * vec4(world + normalize(facing) * sign(dot(facing, L)) * .02 + L * .012, 1.)).xyz * .5 + .5;
    float gap = 0.;
    if (tableWide <= 0. && q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) gap = max(0., (q.z - texture(shadows, vec3(q.xy, layer + float(i))).r) * span);
    float open = gap > .012 ? 0. : 1.;
    // Thin petals and paper let some light reach what lies just behind them.
    vec3 reach = mix(stain * stain * pass * exp(-gap / depth), vec3(1.), open);
    light += power[i] * reach * (max(nl * .9 + .1, 0.) + stain * pass * max(-nl, 0.));
    // Light that bounces between surfaces: a lot between white petals, hardly any between dark ones.
    around += power[i] * (1. - open) * (.22 + .14 * nl);
    if (gloss > 0. && nl > 0.) {
      vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.); float d = nh * nh * (a * a - 1.) + 1.;
      float nv = max(dot(N, V), .05);
      float g = .5 / mix(2. * nl * nv, nl + nv, a);
      glints += power[i] * open * nl * (a * a / (d * d)) * g * (.04 + .4 * pow(1. - max(dot(V, H), 0.), 5.));
    }
  }
  if (tone.w > 0. && kind == 0) {
    // Glitter: thousands of tiny mirrors, each tipped its own way.
    vec2 speck = floor(at * 340.);
    vec3 dice = fract(sin(vec3(dot(speck, vec2(127.1, 311.7)), dot(speck, vec2(269.5, 183.3)), dot(speck, vec2(419.2, 371.9))) + tone.y * 91.) * 43758.5453);
    if (dice.x > .962) {
      vec3 tip = normalize(N + (dice.yzx - .5) * 1.5);
      for (int i = 0; i < ${batch}; i++) glints += power[i] * pow(max(dot(tip, normalize(toLamp[i] + V)), 0.), 60.) * 15. * tone.w / max(gloss, .01);
    }
  }
  vec3 seen = metal > .5 ? base * light * .3 + base * min(glints * 17. * gloss, vec3(5.)) : base * (light + around * base) + glints * gloss * (kind == 3 ? mix(vec3(1.), stain, .55) : vec3(1.));
  if (tableWide > 0.) {
    // The table, as it looked with every light in.
    vec4 kept = texture(table, vec2(.5 + world.x / tableWide * .5, .5 - world.z / tableWide * .5));
    seen *= mix(kept.rgb / max(kept.a, 1.), tableOpen, smoothstep(0., tableWide * .08, world.y)) * tableGain;
  }
  result = vec4(seen + base * glow, 1.);
}`;

const cover = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`;
/** Turns summed light into a picture: exposure, a soft film curve, then screen colors. */
const develop = `#version 300 es
precision highp float; uniform sampler2D sum; uniform float exposure; uniform float clear; out vec4 result;
vec3 film(vec3 x) { return x * (1. + x / 9.) / (.62 + x); }
void main() {
  vec4 total = texelFetch(sum, ivec2(gl_FragCoord.xy), 0);
  vec3 c = total.rgb / max(total.a, 1.) * exposure;
  c = film(c);
  c = clamp(c, 0., 1.);
  c = mix(c, c * c * (3. - 2. * c), .3);
  float gray = dot(c, vec3(.3, .6, .1));
  c = max(mix(vec3(gray), c, 1.08), 0.);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.;
  float cover = clear > 0. ? total.a * clear : 1.;
  result = vec4(clamp(c, 0., 1.) * cover, cover);
}`;

/** Spreads numbers evenly, so any first few already cover the whole range. */
function halton(index: number, base: number) {
  let [result, part] = [0, 1];
  for (let i = index; i > 0; i = Math.floor(i / base)) result += (part /= base) * (i % base);
  return result;
}
type Lamp = { to: Vec; power: Vec };
/** A studio: one big soft window light, a white room around it, and light bounced off the table. */
const lamps: Lamp[] = Array.from({ length: passes * batch }, (_, i) => {
  const [u, v] = [halton(i + 1, 2), halton(i + 1, 3)];
  const around = 2 * Math.PI * u;
  const cone = (middle: Vec, spread: number, power: Vec): Lamp => {
    const [x, y] = sides(unit(middle));
    const r = Math.sqrt(v) * spread;
    return { to: unit(add(add(unit(middle), x, Math.cos(around) * r), y, Math.sin(around) * r)), power };
  };
  if (i % 4 === 0) return cone([-.62, .8, .5], .42, [2.15, 2.08, 1.96]);
  if (i % 4 === 3) return cone([.42, .2, .88], .6, [.62, .62, .63]);
  const y = Math.sqrt(1 - v * .96);
  const flatPart = Math.sqrt(1 - y * y);
  return { to: [Math.cos(around) * flatPart, y, Math.sin(around) * flatPart], power: [.80, .81, .83] };
});

/** This browser or computer can’t draw in 3D. */
export class NoDrawing extends Error {}

export class Engine {
  readonly gl: WebGL2RenderingContext;
  private programs: Record<'scene' | 'shadow' | 'develop', { id: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }>;
  private shadows: WebGLTexture;
  private shadowFrames: WebGLFramebuffer[];
  private held?: { texture: WebGLTexture; frames: WebGLFramebuffer[]; ready: boolean[] };
  private table?: { texture: WebGLTexture; frame: WebGLFramebuffer };
  /** How many passes the kept table has. */
  private laid = 0;
  private sum?: { texture: WebGLTexture; depth: WebGLRenderbuffer; frame: WebGLFramebuffer; width: number; height: number };
  private ramps: WebGLTexture;
  private noise: WebGLTexture;
  private blank: WebGLTexture;
  private crowd: WebGLTexture;
  private hollow: WebGLTexture;
  private shapes = new Map<Shape, { buffers: WebGLBuffer[]; index: WebGLBuffer; type: number }>();
  private ready: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; model: Model; copies: number; type: number }[] = [];
  private scene?: Scene;
  done = 0;

  /** `clear` leaves out the background, for pictures that sit on a page. */
  constructor(readonly canvas: HTMLCanvasElement | OffscreenCanvas, readonly clear = false) {
    const gl = canvas.getContext('webgl2', { alpha: clear, antialias: false, depth: false, preserveDrawingBuffer: true }) as WebGL2RenderingContext | null;
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new NoDrawing('WebGL 2 is missing');
    this.gl = gl;
    const build = (vs: string, fs: string) => {
      const id = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(id, shader);
      }
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getAttachedShaders(id)?.map(shader => gl.getShaderInfoLog(shader)).join('\n') || 'Link failed');
      const at: Record<string, WebGLUniformLocation | null> = {};
      for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
        const name = gl.getActiveUniform(id, i)!.name;
        at[name.replace('[0]', '')] = gl.getUniformLocation(id, name);
      }
      return { id, at };
    };
    this.programs = { scene: build(vertex, fragment), shadow: build(vertex, shadowFragment), develop: build(cover, develop) };
    ({ texture: this.shadows, frames: this.shadowFrames } = this.shadowLayers(batch, gl.DEPTH_COMPONENT24));
    this.ramps = gl.createTexture();
    this.noise = gl.createTexture();
    this.crowd = gl.createTexture();
    this.hollow = gl.createTexture();
    this.blank = this.image({ data: new Uint8Array([255, 255, 255, 255]), size: 1 });
  }

  private shadowLayers(count: number, format: number) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, shadowSize, shadowSize, count);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.NEAREST);
    const frames = Array.from({ length: count }, (_, layer) => {
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, texture, 0, layer);
      gl.drawBuffers([gl.NONE]);
      return frame;
    });
    return { texture, frames };
  }

  /** A picture for a surface. The top half is its color. The lower half is white where the chosen petal color goes. */
  image(photo: TexImageSource | { data: Uint8Array; size: number }) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if ('size' in photo) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, photo.size, photo.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, photo.data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return texture;
  }
  /** One row of 256 tones, in linear light, for each petal color. */
  setRamps(rows: Float32Array) {
    const { gl } = this;
    const [data, height] = [new Float32Array(rows.length / 3 * 4), rows.length / 768];
    for (let i = 0; i < rows.length / 3; i++) data.set([rows[i * 3], rows[i * 3 + 1], rows[i * 3 + 2], 1], i * 4);
    gl.bindTexture(gl.TEXTURE_2D, this.ramps);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, height, 0, gl.RGBA, gl.FLOAT, data);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  }
  setNoise(data: Uint8Array, size: number) { this.gl.deleteTexture(this.noise); this.noise = this.image({ data, size }); }

  private upload(shape: Shape) {
    const known = this.shapes.get(shape);
    if (known) return known;
    const { gl } = this;
    const buffers = [shape.position, shape.normal, shape.uv].map(data => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW);
      return buffer;
    });
    gl.bindVertexArray(null);
    const index = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.index as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW);
    const stored = { buffers, index, type: shape.index instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT };
    this.shapes.set(shape, stored);
    return stored;
  }

  /** Lays out a new scene and forgets the picture so far. Shapes the scene no longer uses are freed unless `keep` says otherwise. */
  show(scene: Scene, width: number, height: number, keep: (shape: Shape) => boolean = () => false) {
    const { gl } = this;
    for (const { vao, buffer } of this.ready) { gl.deleteVertexArray(vao); gl.deleteBuffer(buffer); }
    const used = new Set(scene.models.map(model => model.shape));
    for (const [shape, { buffers, index }] of this.shapes) if (!used.has(shape) && !keep(shape)) {
      for (const buffer of [...buffers, index]) gl.deleteBuffer(buffer);
      this.shapes.delete(shape);
    }
    this.scene = scene;
    if (scene.crowd) {
      gl.bindTexture(gl.TEXTURE_2D, this.crowd);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, neighbors, scene.crowd.length / 4 / neighbors, 0, gl.RGBA, gl.FLOAT, scene.crowd as Float32Array<ArrayBuffer>);
      for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
    }
    if (scene.hollow) {
      const { data, turns, rows } = scene.hollow;
      gl.bindTexture(gl.TEXTURE_2D, this.hollow);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, turns, rows, 0, gl.RED, gl.FLOAT, data as Float32Array<ArrayBuffer>);
      for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    this.ready = scene.models.filter(model => model.copies.length).map(model => {
      const { buffers, index, type } = this.upload(model.shape);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      buffers.forEach((buffer, at) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, at === 2 ? 2 : 3, gl.FLOAT, false, 0, 0); });
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, model.copies as Float32Array<ArrayBuffer>, gl.STATIC_DRAW);
      for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      gl.bindVertexArray(null);
      return { vao, buffer, model, copies: model.copies.length / 16, type };
    });
    if (this.held) this.held.ready = [];
    this.laid = 0;
    this.restart(scene.camera, width, height);
  }

  /** Starts the picture over from another place, keeping everything that is set out. */
  restart(camera: Camera, width: number, height: number) {
    const { gl } = this;
    if (this.scene) this.scene = { ...this.scene, camera };
    if (this.sum?.width !== width || this.sum.height !== height) {
      if (this.sum) { gl.deleteTexture(this.sum.texture); gl.deleteRenderbuffer(this.sum.depth); gl.deleteFramebuffer(this.sum.frame); }
      this.canvas.width = width; this.canvas.height = height;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
      for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
      const depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      this.sum = { texture, depth, frame, width, height };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sum!.frame);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this.follow(camera.turn ?? 0);
    this.done = 0;
  }

  /** Adds four more lights to the picture. Returns false once every light is in. `hold` keeps their shadows for the next frame. */
  step(hold = false) {
    const { gl, scene, sum } = this;
    if (!scene || !sum || this.done >= passes) return false;
    const { center, reach, camera } = scene;
    const group = lamps.slice(this.done * batch, (this.done + 1) * batch);
    const held = hold && this.done < heldPasses ? this.held ??= { ...this.shadowLayers(heldPasses * batch, gl.DEPTH_COMPONENT16), ready: [] } : undefined;
    const layer = held ? this.done * batch : 0;
    const span = reach * 4;
    const matrices = group.map(({ to }, i) => {
      const turn = halton(this.done * batch + i + 1, 5) * 6.28;
      const [x, y] = sides(to);
      return multiply(flat(reach, reach, reach + span), look(add(center, to, reach * 3), center, add([x[0] * Math.cos(turn), x[1] * Math.cos(turn), x[2] * Math.cos(turn)], y, Math.sin(turn))));
    });
    // Sheer cloth lets a different, evenly spread share of dots through each time.
    const seed = this.done * .618034 % 1;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
    const { shadow, scene: main } = this.programs;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, scene.crowd ? this.crowd : this.blank);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, scene.hollow ? this.hollow : this.blank);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.useProgram(shadow.id);
    gl.uniform1f(shadow.at.seed, seed); gl.uniform1i(shadow.at.image, 0);
    gl.viewport(0, 0, shadowSize, shadowSize);
    if (!held?.ready[this.done]) matrices.forEach((matrix, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, held ? held.frames[layer + i] : this.shadowFrames[i]);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.draw(shadow.at, matrix, true);
    });
    if (held) held.ready[this.done] = true;
    // The lens moves a little between passes: smooth edges, and a soft background like a real camera's.
    const [lensAngle, lensOut] = [halton(this.done + 1, 7) * 6.28, Math.sqrt(halton(this.done + 1, 5)) * (camera.blur ?? 0)];
    const back = unit([camera.from[0] - camera.to[0], camera.from[1] - camera.to[1], camera.from[2] - camera.to[2]]);
    const right = unit(cross(camera.up, back));
    const above = cross(back, right);
    const eye = add(add(camera.from, right, Math.cos(lensAngle) * lensOut), above, Math.sin(lensAngle) * lensOut);
    const distance = Math.hypot(camera.from[0] - camera.to[0], camera.from[1] - camera.to[1], camera.from[2] - camera.to[2]);
    const shift: [number, number] = [(halton(this.done + 1, 2) - .5) * 2.2 / sum.width, (halton(this.done + 1, 3) - .5) * 2.2 / sum.height];
    const view = multiply(perspective(camera.height, sum.width / sum.height, distance * .2, distance * 6, shift), look(eye, camera.to, camera.up));
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum.frame);
    gl.viewport(0, 0, sum.width, sum.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // First find what is in front, then add its light once.
    gl.useProgram(shadow.id); gl.activeTexture(gl.TEXTURE0);
    gl.colorMask(false, false, false, false); gl.uniform3fv(shadow.at.eye, eye);
    this.draw(shadow.at, view, false);
    gl.colorMask(true, true, true, true);
    gl.useProgram(main.id);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const { at } = main;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.ramps); gl.uniform1i(at.ramps, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.uniform1i(at.noise, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, held?.texture ?? this.shadows); gl.uniform1i(at.shadows, 3); gl.uniform1f(at.layer, layer);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(at.image, 0);
    gl.uniformMatrix4fv(at.lamps, false, new Float32Array(matrices.flatMap(matrix => [...matrix])));
    gl.uniform3fv(at.toLamp, group.flatMap(lamp => lamp.to));
    gl.uniform3fv(at.power, group.flatMap(lamp => lamp.power));
    gl.uniform1f(at.span, span); gl.uniform1f(at.seed, seed); gl.uniform3fv(at.eye, eye);
    gl.uniform1i(at.table, 5);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.blank);
    const floor = this.ready.find(({ model }) => model.surface.floor)?.model.surface;
    if (floor && !hold && this.laid === this.done) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.tableFrame().frame);
      gl.viewport(0, 0, floorSize, floorSize);
      if (!this.laid) gl.clear(gl.COLOR_BUFFER_BIT);
      this.draw(at, multiply(flat(floor.floor!, .5, 2), look([0, 1, 0], [0, 0, 0], [0, 0, -1])), false, true);
      this.laid++;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sum.frame);
      gl.viewport(0, 0, sum.width, sum.height);
    }
    const kept = hold && floor && this.table && this.laid ? floor : undefined;
    if (kept) {
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.table!.texture);
      // How bright an open spot on the table is, from the first few passes. The kept picture already has its own light.
      const open = (count: number) => [0, 1, 2].map(c => kept.color![c] * lamps.slice(0, count * batch).reduce((all, { to, power }) => all + power[c] * (to[1] * .9 + .1), 0) / count);
      gl.uniform3fv(at.tableGain, open(heldPasses).map(value => 1 / value)); gl.uniform3fv(at.tableOpen, open(this.laid));
    }
    gl.activeTexture(gl.TEXTURE0);
    this.draw(at, view, false, false, kept?.floor);
    gl.disable(gl.BLEND); gl.depthMask(true);
    this.done++;
    return this.done < passes;
  }

  private tableFrame() {
    if (this.table) return this.table;
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, floorSize, floorSize);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return this.table = { texture, frame };
  }
  /** Where the backdrop stands: always behind the bouquet, wherever the camera goes. */
  private follow(turn: number) {
    const { gl } = this;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    for (const { buffer, model } of this.ready) if (model.surface.backdrop) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]));
    }
  }
  private draw(at: Record<string, WebGLUniformLocation | null>, view: Matrix, shadow: boolean, table = false, kept = 0) {
    const { gl } = this;
    gl.uniformMatrix4fv(at.view, false, view);
    gl.uniform1i(at.crowd, 4); gl.uniform1i(at.hollow, 6);
    const { hollow } = this.scene!;
    gl.uniform2f(at.hollowed, hollow?.low ?? 0, hollow ? hollow.high - hollow.low : 0);
    for (const { vao, model, copies, type } of this.ready) {
      const { surface } = model;
      if (table !== !!surface.floor) continue;
      if (shadow && surface.shadow === false || surface.halo && !at.color) continue;
      gl.uniform1i(at.kind, kinds.indexOf(surface.kind)); gl.uniform1i(at.crowded, surface.kind === 'petal' && this.scene?.crowd ? 1 : 0);
      const [low, neck, opens, rim] = !surface.over && this.scene?.within || [0, 0, 0, -1e6];
      gl.uniform4f(at.within, low, neck, opens, rim);
      gl.bindTexture(gl.TEXTURE_2D, surface.image ?? this.blank);
      const { print } = surface;
      gl.uniform4f(at.print, ...(print ? [...print.size, ...print.words] : [0, 0, 1, 1]) as [number, number, number, number]);
      gl.uniform1f(at.cut, print?.cut ? 1 : 0); gl.uniform1f(at.glass, surface.glass ? 1 : 0);
      gl.uniform1i(at.weft, surface.weft ? wefts.indexOf(surface.weft.kind) + 1 : 0); gl.uniform1f(at.weftSize, surface.weft?.size ?? 1);
      // Clear film casts a faint shadow.
      gl.uniform1f(at.solid, (surface.solid ?? 1) * (shadow && surface.solid ? .6 : 1));
      if (at.color) {
        gl.uniform1f(at.tableWide, surface.backdrop ? kept : 0);
        const { color = [.8, .8, .8], edge } = surface;
        gl.uniform3fv(at.inked, print?.ink ?? color);
        gl.uniform3fv(at.color, color); gl.uniform3fv(at.inside, surface.inside ?? color);
        gl.uniform4f(at.edge, ...(edge?.color ?? color), edge?.width ?? -1); gl.uniform4f(at.check, ...(surface.check?.color ?? color), surface.check?.size ?? 0);
        gl.uniform3fv(at.weftInk, surface.weft?.color ?? color);
        gl.uniform1f(at.rough, surface.rough ?? .6); gl.uniform1f(at.shine, surface.shine ?? 0); gl.uniform1f(at.metal, surface.metal ? 1 : 0); gl.uniform1f(at.glow, surface.glow ?? 0); gl.uniform1f(at.halo, surface.halo ?? 0);
        gl.uniform1f(at.through, surface.through ?? 0); gl.uniform1f(at.depth, surface.depth ?? .3); gl.uniform1f(at.grain, surface.grain ?? 0);
        gl.uniform1f(at.scale, .11 / (surface.scale ?? 1)); gl.uniform1f(at.ribs, (surface.ribs ?? 0) * 6.283);
      }
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, model.shape.index.length, type, 0, copies);
    }
    gl.bindVertexArray(null);
  }

  /** Waits for the graphics card, to see how fast it is. */
  settle() { this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.sum!.frame); this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.FLOAT, new Float32Array(4)); }
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }

  /** Puts the light gathered so far on the canvas. */
  develop(exposure = 1) {
    const { gl, sum } = this;
    const { id, at } = this.programs.develop;
    if (!sum) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, sum.width, sum.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(id);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sum.texture);
    gl.uniform1i(at.sum, 0); gl.uniform1f(at.exposure, exposure); gl.uniform1f(at.clear, this.clear ? 1 / Math.max(1, this.done) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
