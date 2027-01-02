import { createSignal, For, onCleanup, onMount } from 'solid-js';
import { site } from '../shared/content';
import { Logo } from './Logo';

const links = [
  { href: '#bouquets', label: 'Bouquets' },
  { href: '#celebrations', label: 'Weddings' },
  { href: '#questions', label: 'Questions' },
  { href: '#footer', label: 'Contact' },
  // DESIGNER OFF: { href: '/design', label: 'Design Your Own' },
];

/** Clear while the hero is behind it. It turns white once the page scrolls. */
export function Header() {
  const [top, setTop] = createSignal(true);
  onMount(() => {
    const check = () => setTop(scrollY < 24);
    check();
    addEventListener('scroll', check, { passive: true });
    onCleanup(() => removeEventListener('scroll', check));
  });
  return <header class="site-header" data-top={top() ? '' : undefined}>
    <div class="shell flex h-full items-center justify-between gap-3 sm:gap-6">
      <a href="/" aria-label={`${site.businessName} home`}><Logo /></a>
      <nav aria-label="Main" class="ml-auto hidden gap-5 min-[900px]:flex lg:gap-8">
        <For each={links}>{link => <a class="text-link" href={link.href}>{link.label}</a>}</For>
      </nav>
      <a class="button button-primary header-request" href="#request">Request Flowers</a>
    </div>
  </header>;
}
