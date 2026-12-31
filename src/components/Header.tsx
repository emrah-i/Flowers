import { For, Show } from 'solid-js';
import { site, telephone } from '../shared/content';
import { Icon } from './Icon';
import { Logo } from './Logo';

const links = [
  { href: '#bouquets', label: 'Bouquets' },
  { href: '#celebrations', label: 'Weddings' },
  { href: '#questions', label: 'Questions' },
  { href: '/design', label: 'Design Your Own' },
];

export function Header() {
  return <header class="site-header">
    <div class="shell flex h-full items-center justify-between gap-3 sm:gap-6">
      <a href="/" aria-label={`${site.businessName} home`}><Logo /></a>
      <nav aria-label="Main" class="ml-auto hidden gap-5 min-[900px]:flex lg:gap-8">
        <For each={links}>{link => <a class="text-link" href={link.href}>{link.label}</a>}</For>
      </nav>
      <div class="flex items-center gap-2">
        <Show when={telephone}>
          <a class="button button-quiet header-phone" href={telephone} aria-label={`Call ${site.phone}`}><Icon name="phone" size={16} /><span class="sm:hidden">Call</span></a>
        </Show>
        <a class="button button-primary header-request" href="#request">Request Flowers</a>
      </div>
    </div>
  </header>;
}
