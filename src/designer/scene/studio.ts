/** One drawing studio per page: keeps the flowers on the graphics card and photographs one bouquet at a time. */
import type { Design } from '../../shared/design';
import { colorRows, load, type Loaded, type Mesh } from './assets';
import { aim, compose, orbit, meshesFor, type Bouquet, type Orbit, type Piece, type View } from './bouquet';
import { Engine, heldPasses, passes, type Camera, type Shape } from './engine';
import { wrinkles } from './noise';
import { print } from './print';

/** The share of the picture kept free at each edge. */
export type Room = { top: number; bottom: number; side: number };
export type Ready = { bouquet: Bouquet; meshes: Map<Mesh, Loaded>; /** Words drawn for each piece that carries some. */ words: Map<Piece, HTMLCanvasElement> };
export type Shot = { bouquet: Bouquet; camera: Camera; aspect: number; /** Points the camera from anywhere, for the free view. */ from: (place: Orbit) => Camera };

/** Fetches every flower a bouquet needs. */
export async function gather(bouquet: Bouquet): Promise<Ready> {
  const names = meshesFor(bouquet.pieces);
  const written = bouquet.pieces.filter(piece => piece.print);
  const [loaded, words] = await Promise.all([Promise.all(names.map(load)), Promise.all(written.map(piece => print(piece.print!)))]);
  return { bouquet, meshes: new Map(names.map((name, i) => [name, loaded[i]])), words: new Map(written.map((piece, i) => [piece, words[i]])) };
}
export const prepare = (design: Design, view: View) => gather(compose(design, view));

export class Studio {
  readonly engine: Engine;
  private pictures = new Map<Mesh, WebGLTexture>();
  private shapes = new Set<Shape>();
  private written: WebGLTexture[] = [];
  /** Old phones and computers without a graphics card use fewer lights. */
  private limit = passes;
  private timed = false;
  constructor(canvas: HTMLCanvasElement | OffscreenCanvas, clear = false) {
    this.engine = new Engine(canvas, clear);
    this.engine.setRamps(colorRows());
    this.engine.setNoise(wrinkles(), 256);
  }
  /** Sets everything out. Call `expose` until it returns false, then `develop`. */
  arrange({ bouquet, meshes, words }: Ready, width: number, height: number, room: Room, place?: Orbit): Shot {
    for (const picture of this.written.splice(0)) this.engine.gl.deleteTexture(picture);
    const models = bouquet.pieces.map(piece => {
      const { shape, copies } = piece;
      let { surface } = piece;
      const written = words.get(piece);
      if (written) { const image = this.engine.image(written); this.written.push(image); surface = { ...surface, image }; }
      else if (surface.print) surface = { ...surface, print: { ...surface.print, words: [1e-6, 1e-6] } };
      const numbers = copies instanceof Float32Array ? copies : new Float32Array(copies);
      if (typeof shape !== 'string') return { shape, surface, copies: numbers };
      const { full, light, picture } = meshes.get(shape)!;
      if (!this.pictures.has(shape)) this.pictures.set(shape, this.engine.image(picture));
      const chosen = bouquet.light ? light : full;
      this.shapes.add(chosen);
      return { shape: chosen, surface: { ...surface, image: this.pictures.get(shape) }, copies: numbers };
    });
    const from = orbit(bouquet, width / height, room);
    const camera = place ? from(place) : aim(bouquet, width / height, room);
    const { center, reach, within, crowd, hollow } = bouquet;
    this.engine.show({ models, camera, center, reach, within, crowd, hollow }, width, height, shape => this.shapes.has(shape));
    return { bouquet, camera, aspect: width / height, from };
  }
  /** Takes the same bouquet from another place, without setting it out again. */
  walk(shot: Shot, place: Orbit, width: number, height: number): Shot {
    const camera = shot.from(place);
    this.engine.restart(camera, width, height);
    return { ...shot, camera };
  }
  /** A quick picture for while it moves. Every frame uses the same lights and the same stored shadows, so they hold still. */
  glance() {
    for (let i = 0; i < heldPasses; i++) this.engine.step(true);
    this.develop();
  }
  /** Lets in a little more light. Returns false once the picture is finished. */
  expose() {
    const more = this.engine.step();
    if (!this.timed && this.engine.done === 2) {
      // The first pass includes setting up, so time the second.
      this.engine.settle();
      const start = performance.now();
      this.engine.step();
      this.engine.settle();
      this.timed = true;
      if (performance.now() - start > 90) this.limit = 9;
    }
    return more && this.engine.done < this.limit;
  }
  /** How much of the light is in, from 0 to 1. */
  get progress() { return this.engine.done / this.limit; }
  develop() { this.engine.develop(.66); }
  /** Takes the whole picture at once. */
  photograph(ready: Ready, width: number, height: number, room: Room) {
    this.arrange(ready, width, height, room);
    while (this.expose());
    this.develop();
  }
}

export const disclaimer = 'This is a computer render, not a photo. Real flowers vary in shape, shade, and size.';

/** Written across every picture that leaves the page, so whoever gets it knows where it came from. */
export const address = 'sefloral.com';
export const watermark = '/designer/watermark.webp';

/** The monogram and address, light with a dark edge, so they show on white paper and on black. */
function stamp(paint: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number, wide: number) {
  const layer = document.createElement('canvas');
  [layer.width, layer.height] = [paint.canvas.width, paint.canvas.height];
  const ink = layer.getContext('2d')!;
  const high = wide * logo.naturalHeight / logo.naturalWidth;
  ink.drawImage(logo, x - wide * .24, y - high * .48, wide * .48, high * .48);
  ink.fillStyle = '#ffffff';
  ink.font = `700 ${wide * .16}px "Instrument Sans", system-ui, sans-serif`;
  ink.textAlign = 'center';
  ink.textBaseline = 'top';
  ink.fillText(address, x, y + wide * .045);
  paint.save();
  paint.globalAlpha = .88;
  paint.shadowBlur = 14;
  paint.shadowColor = 'rgb(47 26 34 / .85)';
  paint.drawImage(layer, 0, 0);
  paint.restore();
}

/** Saves both views side by side, signed with the monogram and address, with the note that it’s a render. */
export async function savePicture(design: Design) {
  const canvas = document.createElement('canvas');
  const logo = new Image();
  logo.src = watermark;
  await Promise.all([logo.decode(), document.fonts.load('700 40px "Instrument Sans"')]);
  const studio = new Studio(canvas);
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [2000, 1330];
  const paint = sheet.getContext('2d')!;
  try {
    for (const [i, view] of (['side', 'top'] as const).entries()) {
      studio.photograph(await prepare(design, view), 1000, 1200, { top: .05, bottom: .05, side: .05 });
      paint.drawImage(canvas, i * 1000, 0);
      stamp(paint, logo, i * 1000 + 500, view === 'side' ? 730 : 1010, 440);
    }
  } finally { studio.engine.dispose(); }
  paint.fillStyle = '#5a1230';
  paint.fillRect(0, 1200, 2000, 130);
  paint.drawImage(logo, 40, 1229, 72 * logo.naturalWidth / logo.naturalHeight, 72);
  paint.fillStyle = '#ffffff';
  paint.textBaseline = 'middle';
  paint.font = '700 54px "Instrument Sans", system-ui, sans-serif';
  paint.fillText(address, 196, 1267);
  paint.font = '26px "Instrument Sans", system-ui, sans-serif';
  paint.textAlign = 'right';
  paint.fillText(disclaimer, 1960, 1266);
  const file = await new Promise<Blob | null>(done => sheet.toBlob(done, 'image/jpeg', .9));
  if (!file) throw new Error('No picture');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'my-bouquet.jpg';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
