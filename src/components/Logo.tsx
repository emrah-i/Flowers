import { site } from '../shared/content';

/** The bouquet and name, trimmed from `../Logos/Logo Trans.png`. */
export function Logo() {
  return <img class="logo" src="/images/logo.webp" width="368" height="240" alt={site.businessName} />;
}
