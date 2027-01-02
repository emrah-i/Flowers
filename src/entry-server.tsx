import { generateHydrationScript, renderToString } from 'solid-js/web';
import App from './App';
import { heroSizes, heroSources } from './components/Hero';
import heroes from './content/heroes.json';
import { preview } from './lib/preview';
import { bouquets, lowestPrice, pages, site } from './shared/content';
import { favorites, startPath } from './shared/daily';

/** One home page for each bouquet it can open with. */
export const startPages = Array.from({ length: favorites }, (_, index) => startPath(index));

export function renderPage(path: keyof typeof pages, firstHero = 0) {
  const home = path === '/';
  const canonical = site.url && path !== '/404' ? new URL(path, site.url).href : '';
  return {
    ...pages[path],
    siteName: site.businessName,
    html: renderToString(() => <App path={path} firstHero={firstHero} />),
    hydration: generateHydrationScript(),
    canonical,
    noindex: preview || !canonical,
    image: canonical ? new URL('/images/share.jpg', canonical).href : '',
    imageAlt: 'Blush garden roses and burgundy ranunculus in pink paper with a burgundy bow',
    preload: home ? [{ srcset: heroSources(heroes[firstHero].id), sizes: heroSizes, media: '' }] : [],
    schema: home && canonical ? {
      '@context': 'https://schema.org',
      '@type': 'Florist',
      name: site.businessName,
      url: canonical,
      logo: new URL('/icon-512.png', canonical).href,
      email: site.email,
      areaServed: site.area,
      priceRange: `From $${lowestPrice}`,
      makesOffer: site.pricesConfirmed ? bouquets.map(item => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Product', name: item.name, description: item.line },
        priceSpecification: { '@type': 'PriceSpecification', minPrice: item.from, priceCurrency: 'USD' },
      })) : undefined,
    } : undefined,
  };
}
