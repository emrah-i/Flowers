import { faArrowRotateLeft, faArrowRotateRight, faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import { createEffect, createSignal, on, onCleanup, onMount, Show } from 'solid-js';
import { Glyph } from '../components/Icon';
import { recipe, type Design } from '../shared/design';
import { pick, steady, zooms, type Orbit, type View } from './scene/bouquet';
import { NoDrawing } from './scene/engine';
import { prepare, Studio, type Room, type Shot } from './scene/studio';

const frame = () => new Promise<number>(requestAnimationFrame);
/** The free view opens a little to one side, so it’s clear that it turns. */
const start: Orbit = { turn: .5, lift: .42, zoom: 1, x: 0, y: 0 };
const said: Record<View, string> = { side: 'from the side', top: 'from above', free: 'from any side' };

/** The live bouquet: a three-dimensional model, lit and photographed again after every change. */
export function Stage(props: { design: Design; view: View; onPick: (part: number) => void; onFail: (reason: 'connection' | 'browser') => void }) {
  let canvas!: HTMLCanvasElement;
  let last!: HTMLCanvasElement;
  let studio: Studio | undefined;
  let shot: Shot | undefined;
  const [size, setSize] = createSignal('');
  const [waiting, setWaiting] = createSignal(true);
  const [again, setAgain] = createSignal(0);
  const [place, setPlace] = createSignal(start);
  const [touched, setTouched] = createSignal(false);
  const free = () => props.view === 'free';

  onMount(() => {
    const measure = () => setSize(`${canvas.clientWidth} ${canvas.clientHeight}`);
    const watch = new ResizeObserver(measure);
    watch.observe(canvas);
    onCleanup(() => watch.disconnect());
    measure();
    // The browser may take the graphics card away, for example while the phone sleeps.
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); studio = undefined; });
    canvas.addEventListener('webglcontextrestored', () => setAgain(count => count + 1));
    // Solid listens for the wheel passively, which could not stop the page from scrolling too.
    canvas.addEventListener('wheel', event => {
      if (!free()) return;
      event.preventDefault();
      zoomAt(Math.exp(-event.deltaY * (event.deltaMode ? .05 : event.ctrlKey ? .01 : .002)), event.clientX, event.clientY);
    }, { passive: false });
  });
  onCleanup(() => { turn++; studio?.engine.dispose(); studio = undefined; });

  /** The whole picture, in pixels: only as many as the screen can show. */
  const full = (wide: number, high: number) => {
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(2_400_000 / (wide * high)));
    return [Math.round(wide * scale), Math.round(high * scale)] as const;
  };
  let turn = 0;
  createEffect(on([() => props.design, () => props.view, size, again], async ([design, view, room], before) => {
    const [wide, high] = room.split(' ').map(Number);
    if (!wide || !high) return;
    if (view === 'free' && before && before[1] !== 'free') { setPlace(start); setTouched(false); }
    const mine = ++turn;
    const slow = setTimeout(() => setWaiting(true), 350);
    try {
      studio ??= new Studio(canvas);
      const ready = await prepare(design, view);
      if (mine !== turn || !studio) return;
      const changed = before?.[0] !== design || before?.[1] !== view;
      // The old picture stays on top until the new one is ready, then fades.
      if (shot) {
        last.width = canvas.width;
        last.height = canvas.height;
        last.getContext('2d')!.drawImage(canvas, 0, 0);
        last.classList.add('d-hold');
      }
      // Buttons and notes sit over the edges, so the bouquet keeps clear of them.
      const small = innerWidth < 900;
      const clear: Room = small ? { top: 58 / high, bottom: 32 / high, side: .03 } : { top: 78 / high, bottom: 116 / high, side: .05 };
      const next = studio.arrange(ready, ...full(wide, high), clear, view === 'free' ? place() : undefined);
      let shown = false;
      const show = () => {
        studio!.develop();
        if (shown) return;
        shown = true;
        shot = next;
        last.classList.remove('d-hold');
        if (changed && !matchMedia('(prefers-reduced-motion: reduce)').matches) last.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' });
        clearTimeout(slow);
        setWaiting(false);
      };
      delete canvas.dataset.ready;
      for (let i = 1; studio.expose(); i++) {
        if (i % 4) continue;
        if (studio.progress > .4) show();
        await frame();
        if (mine !== turn || !studio) return;
      }
      show();
      canvas.dataset.ready = '';
      // Someone may already have started turning it.
      if (view === 'free') void walk();
    } catch (error) {
      if (mine === turn) { setWaiting(false); last.classList.remove('d-hold'); props.onFail(error instanceof NoDrawing ? 'browser' : 'connection'); }
    } finally {
      clearTimeout(slow);
    }
  }));

  let walking = false;
  let drawn: Orbit = start;
  let quality = 1;
  /** Follows the hand with a few lights at a time, then lets in the rest once it stops. */
  async function walk() {
    if (walking || !shot || shot.bouquet.view !== 'free' || canvas.dataset.ready === undefined) return;
    if (drawn === place()) return;
    walking = true;
    const mine = turn;
    const [wide, high] = size().split(' ').map(Number);
    let before = 0;
    try {
      while (mine === turn && studio && shot) {
        if (drawn !== place()) {
          delete canvas.dataset.ready;
          drawn = place();
          // A slower phone draws fewer pixels while moving, so the bouquet keeps up.
          const now = performance.now();
          if (before) quality = now - before > 42 ? Math.max(.35, quality * .8) : now - before < 20 ? Math.min(1, quality * 1.04) : quality;
          before = now;
          const [w, h] = full(wide, high);
          shot = studio.walk(shot, drawn, Math.round(w * quality), Math.round(h * quality));
          studio.glance();
        } else {
          if (before) { shot = studio.walk(shot, drawn, ...full(wide, high)); before = 0; }
          let more = true;
          for (let i = 0; i < 4 && more; i++) more = studio.expose();
          // Show it only once it’s smoother than what is on screen.
          if (!more || studio.progress > .4) studio.develop();
          if (!more) { canvas.dataset.ready = ''; break; }
        }
        await frame();
      }
    } finally { walking = false; }
  }
  const move = (change: Partial<Orbit>) => {
    setTouched(true);
    setPlace(now => steady({ ...now, ...change }));
    void walk();
  };
  /** Zooms toward a point, so what is under the pointer stays there. */
  function zoomAt(by: number, clientX: number, clientY: number, slide = [0, 0]) {
    const box = canvas.getBoundingClientRect();
    const [px, py] = [(clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2];
    const { zoom, x, y } = place();
    const next = Math.min(zooms[1], Math.max(zooms[0], zoom * by));
    const drift = 1 / zoom - 1 / next;
    move({ zoom: next, x: x + px * drift - slide[0] / box.width * 2 / next, y: y + py * drift + slide[1] / box.height * 2 / next });
  }

  // One finger or the mouse turns it. Two fingers zoom and slide.
  const fingers = new Map<number, { x: number; y: number }>();
  let travelled = 0;
  const middle = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };
  const press = (event: PointerEvent) => {
    travelled = 0;
    if (!free() || event.button) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
  };
  const drag = (event: PointerEvent) => {
    const from = fingers.get(event.pointerId);
    if (!from) { canvas.classList.toggle('pickable', partAt(event) !== undefined); return; }
    const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
    travelled += Math.hypot(dx, dy);
    if (fingers.size === 2) {
      const was = middle();
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const now = middle();
      zoomAt(now.apart / was.apart, now.x, now.y, [now.x - was.x, now.y - was.y]);
      return;
    }
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size > 2 || travelled < 5) return;
    // Slower up close, so small moves stay small.
    const pace = .0085 / Math.sqrt(place().zoom);
    move({ turn: place().turn - dx * pace, lift: place().lift + dy * pace });
  };
  const release = (event: PointerEvent) => fingers.delete(event.pointerId);

  const partAt = (event: MouseEvent) => {
    if (!shot) return;
    const box = canvas.getBoundingClientRect();
    return pick(shot.bouquet, shot.camera, (event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2, shot.aspect)?.part;
  };
  const zoomBy = (by: number) => { const { zoom, x, y } = place(); move({ zoom: zoom * by, x, y }); };
  return <>
    <canvas ref={canvas} classList={{ 'd-picture': true, 'd-free': free() }} role="img" aria-label={`Your design, ${said[props.view]}. ${recipe(props.design).map(line => `${line.label}: ${line.value}`).join('. ')}.`}
      onClick={event => { if (travelled >= 5) return; const part = partAt(event); if (part !== undefined) props.onPick(part); }}
      onPointerDown={press} onPointerMove={drag} onPointerUp={release} onPointerCancel={release} />
    <canvas ref={last} class="d-picture d-last" aria-hidden="true" />
    <Show when={waiting()}><p class="d-waiting">Arranging your flowers…</p></Show>
    <Show when={free()}>
      <Show when={!touched() && !waiting()}><p class="d-tip">Drag to turn. Scroll or pinch to zoom.</p></Show>
      <div class="d-move" role="group" aria-label="Move the picture">
        <button type="button" aria-label="Zoom in" disabled={place().zoom >= zooms[1]} onClick={() => zoomBy(1.4)}><Glyph icon={faPlus} size={16} /></button>
        <button type="button" aria-label="Zoom out" disabled={place().zoom <= zooms[0]} onClick={() => zoomBy(1 / 1.4)}><Glyph icon={faMinus} size={16} /></button>
        <button type="button" aria-label="Turn left" onClick={() => move({ turn: place().turn + Math.PI / 8 })}><Glyph icon={faArrowRotateLeft} size={16} /></button>
        <button type="button" aria-label="Turn right" onClick={() => move({ turn: place().turn - Math.PI / 8 })}><Glyph icon={faArrowRotateRight} size={16} /></button>
      </div>
    </Show>
  </>;
}
