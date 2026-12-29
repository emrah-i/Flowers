import { generateHydrationScript, renderToString } from 'solid-js/web';
import App, { heroSizes } from './App';
import { photoSources } from './components/Photo';
import { preview } from './lib/preview';
import { bouquets, lowestPrice, pages, site } from './shared/content';

export function renderPage(path: keyof typeof pages) {
  const home = path === '/';
  const canonical = site.url && home ? new URL('/', site.url).href : '';
  return {
    ...pages[path],
    html: renderToString(() => <App path={path} />),
    hydration: generateHydrationScript(),
    canonical,
    noindex: preview || !home || !canonical,
    image: canonical ? new URL('/images/ribbon-bouquet-960.webp', canonical).href : '',
    preload: home ? [{ srcset: photoSources('ribbon-bouquet'), sizes: heroSizes, media: '' }] : [],
    schema: canonical ? {
      '@context': 'https://schema.org',
      '@type': 'Florist',
      name: site.businessName,
      url: canonical,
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
