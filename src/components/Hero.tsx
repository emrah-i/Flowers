import { createEffect, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import heroes from '../content/heroes.json';
import { selectItem } from '../lib/selection';
import { bouquets, lowestPrice, price, site } from '../shared/content';
import { turnsFrom } from '../shared/daily';
import { Icon } from './Icon';
import { Petals } from './Petals';
import { Underlined } from './Ribbon';

export const heroSizes = '(min-width: 900px) min(54vw, 820px), min(100vw, 560px)';
export const heroSources = (id: string) => [800, 1400].map(size => `/images/hero-${id}-${size}.webp ${size}w`).join(', ');

const priceOf = (id: string) => bouquets.find(item => item.photo === id)?.from;
/** How long each bouquet stays before the next one fades in, and how long one stays after someone chooses it. */
const stay = 4500;
const stayChosen = 8000;

/** The favorites, the rest of the menu and two celebration pieces, standing on the page itself. They take turns, and wait a little longer on one that someone chooses. The page takes a tint from the one showing. `first` changes every day. */
export function Hero(props: { first: number }) {
  const { first } = props;
  const turns = turnsFrom(first);
  const [active, setActive] = createSignal(first);
  const [leaving, setLeaving] = createSignal(-1);
  /** The one asked for. It becomes active once its picture has arrived, so nothing fades in half loaded. */
  const [chosen, setChosen] = createSignal(first);
  // Each of the others loads shortly before its turn, so the first one arrives sooner.
  const [loaded, setLoaded] = createSignal([first]);
  const [ready, setReady] = createSignal(false);
  const [moving, setMoving] = createSignal(true);
  // A new object each time, so choosing the same bouquet again starts its wait over.
  const [wait, setWait] = createSignal({ time: stay });
  const [seen, setSeen] = createSignal(false);
  // The words hold still while someone is about to use the link in them.
  const [hovered, setHovered] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const pictures: HTMLImageElement[] = [];
  let stage!: HTMLDivElement;

  const load = (index: number) => { if (!loaded().includes(index)) setLoaded([...loaded(), index]); };
  const following = () => turns[(turns.indexOf(active()) + 1) % turns.length];
  async function show(index: number) {
    setChosen(index);
    load(index);
    const arrived = await pictures[index].decode().then(() => true, () => false);
    if (chosen() !== index || active() === index) return;
    if (!arrived) { setChosen(active()); return; }
    setLeaving(active());
    setActive(index);
  }
  function choose(index: number) {
    setWait({ time: stayChosen });
    void show(index);
  }

  onMount(() => {
    setReady(true);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setMoving(false);
    const observer = new IntersectionObserver(entries => setSeen(entries.at(-1)!.isIntersecting));
    observer.observe(stage);
    onCleanup(() => observer.disconnect());
  });
  createEffect(() => {
    if (!moving() || !seen() || hovered() || focused()) return;
    const { time } = wait();
    const next = following();
    load(next);
    const timer = setInterval(() => {
      if (document.hidden) return;
      setWait({ time: stay });
      void show(next);
    }, time);
    onCleanup(() => clearInterval(timer));
  });

  return <section class="hero" data-first={first} data-tone={heroes[active()].tone} aria-labelledby="hero-title">
    <Petals />
    <div class="hero-copy">
      <h1 id="hero-title">Fresh Flowers, <Underlined>Tied by Hand</Underlined></h1>
      <p class="lead">Bouquets, baskets, and wedding flowers for {site.area}. Choose a day, and they’ll be ready.</p>
      <div id="hero-actions" class="hero-actions">
        <a class="button button-primary" href="#request">Request Flowers</a>
        <a class="button button-quiet" href="#bouquets">See the Bouquets</a>
        {/* DESIGNER OFF: <a class="button button-quiet" href="/design">Design Your Own</a> */}
      </div>
      <ul role="list" class="hero-facts">
        <li>From {price(lowestPrice)}</li>
        <li>Pickup or delivery</li>
        <li>Nothing to pay today</li>
      </ul>
    </div>
    <div class="hero-show">
      <div class="hero-stage" ref={stage}>
        <For each={heroes}>{(item, index) => <Show when={loaded().includes(index())}>
          <img ref={image => { pictures[index()] = image; }} classList={{ 'hero-bouquet': true, active: active() === index(), leaving: leaving() === index() && active() !== index() }}
            src={`/images/hero-${item.id}-800.webp`} srcset={heroSources(item.id)} sizes={heroSizes}
            width="1400" height="1400" alt={active() === index() ? item.name : ''} fetchpriority={index() === first ? 'high' : 'low'} />
        </Show>}</For>
      </div>
      <div class="hero-choices">
        <div class="hero-picks" role="group" aria-label="Show another bouquet">
          <For each={heroes}>{(item, index) => <button type="button" aria-pressed={chosen() === index()} aria-label={item.name} onClick={() => choose(index())}>
            <img src={`/images/hero-${item.id}-160.webp`} width="160" height="160" alt="" />
          </button>}</For>
        </div>
        <div class="hero-names" onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)} onFocusIn={() => setFocused(true)} onFocusOut={() => setFocused(false)}>
          <For each={heroes}>{(item, index) => <Show when={index() === first || ready()}>
            <p classList={{ active: active() === index() }} inert={active() !== index()} aria-hidden={active() === index() ? undefined : 'true'}>
              <b>{item.name}</b>
              <Show when={priceOf(item.id)} fallback={<Show when={item.season}><span>In season {item.season}</span></Show>}>{from => <span>From {price(from())}</span>}</Show>
              <small>A computer picture</small>
              <a class="text-link" href="#request" onClick={() => selectItem(item.item)}>Request this<span class="sr-only"> {item.name}</span> <Icon name="arrow" size={13} /></a>
              {/* DESIGNER OFF: <a class="text-link" href={`/design?d=${item.design}`}>Make it yours <Icon name="arrow" size={13} /></a> */}
            </p>
          </Show>}</For>
        </div>
      </div>
    </div>
  </section>;
}
