import { generateHydrationScript, renderToString } from 'solid-js/web';
import App from './App';
import { firstHero, heroSizes, heroSources } from './components/Hero';
import { preview } from './lib/preview';
import { bouquets, lowestPrice, pages, site } from './shared/content';

export function renderPage(path: keyof typeof pages) {
  const home = path === '/';
  const canonical = site.url && path !== '/404' ? new URL(path, site.url).href : '';
  return {
    ...pages[path],
    html: renderToString(() => <App path={path} />),
    hydration: generateHydrationScript(),
    canonical,
    noindex: preview || !canonical,
    image: canonical ? new URL('/images/share.jpg', canonical).href : '',
    preload: home ? [{ srcset: heroSources(firstHero), sizes: heroSizes, media: '' }] : [],
    schema: home && canonical ? {
      '@context': 'https://schema.org',
      '@type': 'Florist',
      name: site.businessName,
      url: canonical,
      logo: new URL('/icon-512.png', canonical).href,
      email: site.email,
      telephone: site.phonePlaceholder ? undefined : site.phone || undefined,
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
