import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { Faq } from './components/Faq';
import { Fold } from './components/Fold';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Icon } from './components/Icon';
import { Logo } from './components/Logo';
import { MobileBar } from './components/MobileBar';
import { Petals } from './components/Petals';
import { Photo } from './components/Photo';
import { PictureCredits } from './components/PictureCredits';
import { RequestForm } from './components/RequestForm';
import { Reviews } from './components/Reviews';
import { Bow, LongRibbon, RingsOnRibbon, Underlined } from './components/Ribbon';
// DESIGNER OFF: import heroes from './content/heroes.json';
import { revealOnScroll, scrollLinks } from './lib/motion';
import { selectItem } from './lib/selection';
import { bouquets, celebration, price, site, steps } from './shared/content';

function Bouquets() {
  return <section id="bouquets" aria-labelledby="bouquets-title">
    <div class="shell section">
      <div class="section-head" data-reveal>
        <h2 id="bouquets-title">Start With a <Underlined>Bouquet</Underlined></h2>
        <p>Every one is made for your day, in your colors. The price is where each one starts.</p>
      </div>
      <ul role="list" class="bouquets">
        <For each={bouquets}>{item => <li class="bouquet" data-reveal>
          <div class="bouquet-photo"><Photo id={item.photo} sizes="(min-width: 1000px) 23vw, (min-width: 620px) 45vw, 40vw" /></div>
          <div>
            <h3>{item.name}</h3>
            <p>{item.line}</p>
            <p class="bouquet-price">From {price(item.from)}</p>
            <a class="text-link bouquet-link" href="#request" onClick={() => selectItem(item.id)}>
              Request this<span class="sr-only"> {item.name}</span> <Icon name="arrow" size={13} />
            </a>
          </div>
        </li>}</For>
      </ul>
      <p class="picture-note">These are computer pictures. Real flowers vary in shape and shade.</p>
      <PictureCredits />
      <div class="design-own" data-reveal>
        <div class="design-own-pictures" aria-hidden="true">
          <For each={['basket', 'round-wrap', 'box']}>{name => <img src={`/images/design-${name}.webp`} width="200" height="235" alt="" loading="lazy" />}</For>
        </div>
        <div>
          <h3>Have Your Own Idea?</h3>
          <p>Tell us the flowers, the colors, and whether you’d like a basket, a box, or paper. You can add a photo of a bouquet you love, too.</p>
          {/* DESIGNER OFF: <p>Choose the flowers, then a basket, a box, or paper with a pointed or round edge, and watch a computer picture of your bouquet come together.</p> */}
        </div>
        <a class="button button-quiet" href="#request" onClick={() => selectItem('other')}>Tell Us Your Idea</a>
        {/* DESIGNER OFF: <a class="button button-quiet" href="/design">Design Your Own Bouquet</a> */}
      </div>
    </div>
  </section>;
}

// DESIGNER OFF: const bridalDesign = heroes.find(item => item.id === 'bridal')!.design;
function Celebrations() {
  return <section id="celebrations" class="celebrations-section" aria-labelledby="celebrations-title">
    <div class="shell section celebrations">
      <div class="celebrations-photos" data-reveal="each">
        <For each={['cascade', 'henna', 'boutonniere', 'anniversary', 'baby'] as const}>{id => <Photo id={id} sizes="(min-width: 900px) 22vw, 45vw" />}</For>
      </div>
      <div data-reveal>
        <h2 id="celebrations-title">Flowers for the <Underlined>Whole Celebration</Underlined></h2>
        <p class="lead after-heading">From the engagement to the baby’s celebration, one florist who knows your colors.</p>
        <RingsOnRibbon />
        <dl class="celebration-list">
          <For each={celebration}>{part => <div>
            <dt>{part.name}<Show when={part.turkish}> <span lang="tr">{part.turkish}</span></Show></dt>
            <dd>{part.line}</dd>
          </div>}</For>
        </dl>
        <a class="button button-primary" href="#request" onClick={() => selectItem('celebration')}>Plan Celebration Flowers</a>
        <p class="design-line">Only need the bridal bouquet? <a class="inline-link" href="#request" onClick={() => selectItem('bridal')}>Request it by itself</a></p>
        {/* DESIGNER OFF: <p class="design-line">Have a bridal bouquet in mind? <a class="inline-link" href={`/design?d=${bridalDesign}`}>Design it yourself</a></p> */}
      </div>
    </div>
  </section>;
}

function Questions() {
  return <section id="questions" aria-labelledby="questions-title">
    <div class="shell section questions" data-reveal="each">
      <div>
        <h2 id="questions-title">Good to <Underlined>Know</Underlined></h2>
        <p class="after-heading">Something else on your mind? Email <a class="inline-link" href={`mailto:${site.email}`}>{site.email}</a>.</p>
      </div>
      <Faq />
    </div>
  </section>;
}

function Request() {
  return <section id="request" class="request" aria-labelledby="request-title">
    <LongRibbon />
    <Petals />
    <div class="shell section request-grid">
      <div class="request-copy">
        <h2 id="request-title" data-reveal>Tell Us the Day. <Underlined>We’ll Tie the Bow.</Underlined></h2>
        <ol role="list" class="steps" data-reveal="each">
          <For each={steps}>{step => <li><h3>{step.title}</h3><p>{step.line}</p></li>}</For>
        </ol>
      </div>
      <div class="request-card" data-reveal><Bow /><RequestForm /></div>
    </div>
  </section>;
}

function Footer() {
  const [open, setOpen] = createSignal(false);
  return <footer id="footer" class="site-footer">
    <div class="shell footer-grid">
      <div class="footer-brand"><Logo /><p>Hand-tied flowers for {site.area}.</p></div>
      <Fold class="privacy" id="privacy" open={open()} onChange={setOpen} summary={<><span>How we use your details</span><Icon name="chevron" size={12} /></>}>
        <p>When you send a request, we use your name, contact details, and notes to reply and prepare your order. Cloudflare hosts this site and helps block spam, and Resend delivers the email to us. We don’t sell your details, use advertising cookies, or add you to a mailing list. To have your details deleted, email {site.email}.</p>
      </Fold>
      <ul role="list" class="footer-contact">
        <li><a class="text-link" href={`mailto:${site.email}`}>{site.email}</a></li>
        <Show when={site.instagram}><li><a class="text-link" href={site.instagram} rel="noopener">Instagram</a></li></Show>
      </ul>
      <p class="copyright">© {new Date().getUTCFullYear()} {site.legalName || site.businessName}</p>
    </div>
  </footer>;
}

function NotFound() {
  return <main id="main" class="not-found">
    <a href="/" aria-label={`${site.businessName} home`}><Logo /></a>
    <h1>This Page Isn’t Here</h1>
    <p>The link may be old or mistyped.</p>
    <a class="button button-primary" href="/">Back to the Flowers</a>
  </main>;
}

// DESIGNER OFF: the page at /design.
// /** Shown until the bouquet designer loads. The designer replaces it in the browser. */
// function DesignPlaceholder() {
//   return <main id="main" class="not-found">
//     <a href="/" aria-label={`${site.businessName} home`}><Logo /></a>
//     <h1>Design Your Bouquet</h1>
//     <p id="designer-status">Gathering the flowers…</p>
//     <noscript><p>The designer needs JavaScript. You can also email us at {site.email}.</p></noscript>
//   </main>;
// }
//
// export const isDesigner = (path: string) => /^\/design(?:\/|\.html)?$/.test(path);

export default function App(props: { path: string; firstHero?: number }) {
  onMount(() => { for (const stop of [scrollLinks(), revealOnScroll()]) onCleanup(stop); });
  // DESIGNER OFF: the fallback was {isDesigner(props.path) ? <DesignPlaceholder /> : <NotFound />}.
  return <Show when={props.path === '/' || props.path === '/index.html'} fallback={<NotFound />}>
    <a href="#main" class="skip-link">Skip to content</a>
    <Header />
    <main id="main" tabindex="-1">
      <Hero first={props.firstHero ?? 0} />
      <Bouquets />
      <Celebrations />
      <Reviews />
      <Questions />
      <Request />
    </main>
    <Footer />
    <MobileBar label="Request Flowers" />
  </Show>;
}
