import { createSignal, For, onMount, Show } from 'solid-js';
import heroes from '../content/heroes.json';
import { lowestPrice, price, site } from '../shared/content';
import { Icon } from './Icon';
import { Underlined } from './Ribbon';

export const heroSizes = '(min-width: 900px) min(54vw, 820px), min(100vw, 560px)';
export const heroSources = (id: string) => [800, 1400].map(size => `/images/hero-${id}-${size}.webp ${size}w`).join(', ');
export const firstHero = heroes[0].id;

/** Bouquets from the designer, standing on the page itself. Choosing another fades it in. */
export function Hero() {
  const [active, setActive] = createSignal(0);
  // The others wait until the page is ready, so the first one arrives sooner.
  const [ready, setReady] = createSignal(false);
  onMount(() => setReady(true));
  return <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <h1 id="hero-title">Fresh Flowers, <Underlined>Tied by Hand</Underlined></h1>
      <p class="lead">Bouquets, roses, and wedding flowers for {site.area}. Choose a day, and they’ll be ready.</p>
      <div id="hero-actions" class="hero-actions">
        <a class="button button-primary" href="#request">Request Flowers</a>
        <a class="button button-quiet" href="/design">Design Your Own</a>
      </div>
      <ul role="list" class="hero-facts">
        <li>From {price(lowestPrice)}</li>
        <li>Pickup or delivery</li>
        <li>Nothing to pay today</li>
      </ul>
    </div>
    <div class="hero-show">
      <div class="hero-stage">
        <For each={heroes}>{(item, index) => <Show when={!index() || ready()}>
          <img classList={{ 'hero-bouquet': true, active: active() === index() }} src={`/images/hero-${item.id}-800.webp`} srcset={heroSources(item.id)} sizes={heroSizes}
            width="1400" height="1400" alt={active() === index() ? `${item.name}, a bouquet made in our designer` : ''} fetchpriority={index() ? 'low' : 'high'} />
        </Show>}</For>
      </div>
      <div class="hero-choices">
        <div class="hero-picks" role="group" aria-label="Show another bouquet">
          <For each={heroes}>{(item, index) => <button type="button" aria-pressed={active() === index()} aria-label={item.name} onClick={() => setActive(index())}>
            <img src={`/images/hero-${item.id}-160.webp`} width="160" height="160" alt="" />
          </button>}</For>
        </div>
        <p><b>{heroes[active()].name}</b><small>A computer picture from our designer</small>
          <a class="text-link" href={`/design?d=${heroes[active()].design}`}>Make it yours <Icon name="arrow" size={13} /></a></p>
      </div>
    </div>
  </section>;
}
