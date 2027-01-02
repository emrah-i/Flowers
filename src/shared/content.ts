import bouquetList from '../content/bouquets.json';
import photoList from '../content/photos.json';
import siteConfig from '../content/site.json';

export type PhotoId = keyof typeof photoList;
export const photo = (id: PhotoId) => photoList[id];

type Review = { name: string; occasion?: string; text: string };
export const site = { ...siteConfig, reviews: siteConfig.reviews as Review[] };

export type Bouquet = { id: string; name: string; from: number; photo: PhotoId; line: string };
export const bouquets = bouquetList as Bouquet[];
export const price = (amount: number) => `$${amount.toLocaleString('en-US')}`;
export const lowestPrice = Math.min(...bouquets.map(item => item.from));

/** What the request form offers: every bouquet, the two flowers that only the top of the page shows, then the open-ended choices. */
export const requestItems = [
  ...bouquets.map(({ id, name }) => ({ id, name })),
  { id: 'tulips', name: 'Tulip Bouquet' },
  { id: 'lilies', name: 'Lily Bouquet' },
  { id: 'celebration', name: 'Wedding or event flowers' },
  { id: 'other', name: 'Something else' },
];

export const celebration = [
  { name: 'The engagement', turkish: 'Söz, şerbet, nişan', line: 'A bouquet to bring to her family, flowers for the sherbet table, and a ribbon for the rings.' },
  { name: 'Henna night', turkish: 'Kına gecesi', line: 'Deep reds around the tray, the candles, and the bride’s seat.' },
  { name: 'The wedding', turkish: 'Düğün', line: 'Her bouquet and his boutonniere, with matching flowers for the two standing beside them.' },
  { name: 'Anniversaries', turkish: 'Yıl dönümü', line: 'Red roses in a heart-shaped box, or the colors you were married in.' },
  { name: 'The baby’s celebration', turkish: 'Beşik Toyu', line: 'Flowers in soft colors, in a box or a basket, for the party, about 40 days after the birth, when mom has recovered and everyone gathers to meet the baby.' },
];

export const steps = [
  { title: 'Send your request', line: 'It takes about a minute, and there’s nothing to pay here.' },
  { title: 'We confirm the details', line: `Within ${site.replyTime}, we agree on the design, the price, and the time.` },
  { title: 'Your flowers are ready', line: 'Pick them up, or we’ll bring them to your door.' },
];

export const faqs = [
  { question: 'How far ahead should I order?', answer: 'Two or three days is comfortable for a bouquet. For weddings and engagements, write to us as soon as you have a date, even if nothing else is settled.' },
  { question: 'Where do you deliver?', answer: 'Around the DMV: the Maryland suburbs, DC, and Northern Virginia. The delivery fee depends on the distance, and we’ll tell you what it is before you agree to anything.' },
  { question: 'Will mine look exactly like the picture?', answer: 'The pictures here are made on a computer, and yours will be real flowers. It will have the same size, shape, and feel. Flowers change with the season, so we match the colors and swap in stems of equal value when we need to. We’ll ask you before any big change.' },
  { question: 'How do I pay?', answer: 'Not on this site. The form only sends us your request. Once we’ve agreed on the design, price, and time, we’ll send you the payment details.' },
];

export const pages = {
  '/': {
    title: `Hand-Tied Bouquets and Wedding Flowers in the DMV | ${site.businessName}`,
    description: `Bouquets, rose boxes, flower baskets, engagement flowers, and wedding flowers made by hand for ${site.area}. From ${price(lowestPrice)}, with pickup or delivery.`,
  },
  // DESIGNER OFF: its title and description.
  // '/design': {
  //   title: `Design Your Own Bouquet | ${site.businessName}`,
  //   description: 'Choose the flowers, greenery, ribbon, and paper, box, or basket, and watch your bouquet come together.',
  // },
  '/404': { title: `Page Not Found | ${site.businessName}`, description: 'This page doesn’t exist.' },
};
