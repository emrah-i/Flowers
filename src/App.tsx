import { For, Show } from 'solid-js';
import { Faq } from './components/Faq';
import { Header } from './components/Header';
import { Icon } from './components/Icon';
import { Logo } from './components/Logo';
import { MobileBar } from './components/MobileBar';
import { Photo } from './components/Photo';
import { RequestForm } from './components/RequestForm';
import { Reviews } from './components/Reviews';
import { Bow, RingsOnRibbon } from './components/Ribbon';
import { selectItem } from './lib/selection';
import { bouquets, celebration, lowestPrice, price, site, steps, telephone } from './shared/content';

export const heroSizes = '(min-width: 900px) 48vw, 100vw';

function Hero() {
  return <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <h1 id="hero-title">Fresh Flowers, <span class="ribbon-underline">Tied by Hand</span></h1>
      <p class="lead">Bouquets, roses, and wedding flowers for {site.area}. Choose a day, and they’ll be ready.</p>
      <div id="hero-actions" class="flex flex-wrap items-center gap-x-7 gap-y-4">
        <a class="button button-primary" href="#request">Request Flowers</a>
        <a class="text-link" href="#bouquets">See the bouquets <Icon name="arrow" size={14} /></a>
      </div>
      <ul role="list" class="hero-facts">
        <li>From {price(lowestPrice)}</li>
        <li>Pickup or delivery</li>
        <li>Nothing to pay today</li>
      </ul>
    </div>
    <Photo id="ribbon-bouquet" class="hero-photo" sizes={heroSizes} priority />
  </section>;
}

function Bouquets() {
  return <section id="bouquets" aria-labelledby="bouquets-title">
    <div class="shell section">
      <div class="section-head">
        <h2 id="bouquets-title">Start With a <span class="ribbon-underline">Bouquet</span></h2>
        <p>Every one is made for your day, in your colors. The price is where each one starts.</p>
      </div>
      <ul role="list" class="bouquets">
        <For each={bouquets}>{item => <li class="bouquet">
          <Photo id={item.photo} sizes="(min-width: 1000px) 30vw, (min-width: 620px) 45vw, 40vw" />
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
    </div>
  </section>;
}

function Celebrations() {
  return <section id="celebrations" class="bg-blush" aria-labelledby="celebrations-title">
    <div class="shell section celebrations">
      <div class="celebrations-photos">
        <Photo id="table-flowers" sizes="(min-width: 900px) 36vw, 70vw" />
        <Photo id="florist-hands" sizes="(min-width: 900px) 20vw, 40vw" />
      </div>
      <div>
        <h2 id="celebrations-title">Flowers for the <span class="ribbon-underline">Whole Celebration</span></h2>
        <p class="lead after-heading">From the first visit to the last dance, one florist keeps it all matching.</p>
        <RingsOnRibbon />
        <dl class="celebration-list">
          <For each={celebration}>{part => <div>
            <dt>{part.name}<Show when={part.turkish}> <span lang="tr">{part.turkish}</span></Show></dt>
            <dd>{part.line}</dd>
          </div>}</For>
        </dl>
        <a class="button button-primary" href="#request" onClick={() => selectItem('celebration')}>Plan Celebration Flowers</a>
      </div>
    </div>
  </section>;
}

function Questions() {
  return <section id="questions" aria-labelledby="questions-title">
    <div class="shell section questions">
      <div>
        <h2 id="questions-title">Good to <span class="ribbon-underline">Know</span></h2>
        <p class="after-heading">Something else on your mind? {telephone
          ? <>Call or text <a class="inline-link" href={telephone}>{site.phone}</a>.</>
          : <>Email <a class="inline-link" href={`mailto:${site.email}`}>{site.email}</a>.</>}</p>
      </div>
      <Faq />
    </div>
  </section>;
}

function Request() {
  return <section id="request" class="request" aria-labelledby="request-title">
    <div class="shell section request-grid">
      <div class="request-copy">
        <h2 id="request-title">Tell Us the Day. <span class="ribbon-underline">We’ll Tie the Bow.</span></h2>
        <ol role="list" class="steps">
          <For each={steps}>{step => <li><h3>{step.title}</h3><p>{step.line}</p></li>}</For>
        </ol>
      </div>
      <div class="request-card"><Bow /><RequestForm /></div>
    </div>
  </section>;
}

function Footer() {
  return <footer id="footer" class="site-footer">
    <div class="shell footer-grid">
      <div class="footer-brand"><Logo /><p>Hand-tied flowers for {site.area}.</p></div>
      <ul role="list">
        <Show when={telephone}><li><a class="text-link" href={telephone}>{site.phone}</a></li></Show>
        <li><a class="text-link" href={`mailto:${site.email}`}>{site.email}</a></li>
        <Show when={site.instagram}><li><a class="text-link" href={site.instagram} rel="noopener">Instagram</a></li></Show>
      </ul>
      <details class="privacy" id="privacy">
        <summary>How we use your details</summary>
        <p>When you send a request, we use your name, contact details, and notes to reply and prepare your order. Cloudflare hosts this site and helps block spam, and Resend delivers the email to us. We don’t sell your details, use advertising cookies, or add you to a mailing list. To have your details deleted, email {site.email}.</p>
      </details>
      <p class="text-sm">© {new Date().getUTCFullYear()} {site.legalName || site.businessName}</p>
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

export default function App(props: { path: string }) {
  return <Show when={props.path === '/' || props.path === '/index.html'} fallback={<NotFound />}>
    <a href="#main" class="skip-link">Skip to content</a>
    <Header />
    <main id="main" tabindex="-1">
      <Hero />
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
