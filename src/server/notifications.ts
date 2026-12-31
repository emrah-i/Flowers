import { bouquets, price, requestItems, site } from '../shared/content';
import { decode, encode, plain, recipe, typeOf, type Design } from '../shared/design';
import type { Inquiry } from './inquiry';
import { longDate } from '../shared/validate';
import type { Env } from './env';

const methodNames = { text: 'Text', whatsapp: 'WhatsApp', email: 'Email' };

/** A link that opens the reply in one tap. */
export function replyLink({ method, contact }: Pick<Inquiry, 'method' | 'contact'>) {
  if (method === 'whatsapp') return `https://wa.me/${contact.replace(/\D/g, '')}`;
  return method === 'text' ? `sms:${contact}` : `mailto:${contact}`;
}

const designLink = (design: Design) => new URL(`/design?d=${encode(design)}`, site.url || 'http://localhost:8801').href;

export function inquiryEmails(env: Pick<Env, 'EMAIL_FROM' | 'LEAD_EMAIL'>, data: Inquiry) {
  const design = decode(data.design);
  const item = design ? `Custom ${typeOf(design).name}` : requestItems.find(entry => entry.id === data.item)!.name;
  const from = bouquets.find(entry => entry.id === data.item)?.from;
  const date = longDate(data.date);
  /** `words` adds what the customer typed. Without it, everything comes from our own lists, so it is safe to send to anyone. */
  const choices = (words: boolean) => [
    `Flowers: ${item}${from ? ` (from ${price(from)})` : ''}`,
    `Needed on: ${date}`,
    data.receive === 'delivery' ? `Delivery to ZIP ${data.zip}` : 'Pickup',
    ...(data.photo ? ['Example photo: attached to the request'] : []),
    ...(design ? ['', 'The design:', ...recipe(design, words).map(({ label, value }) => `${label}: ${value}`), '', `See it: ${designLink(words ? design : { ...design, letters: plain.letters, banner: plain.banner, note: plain.note })}`] : []),
  ];
  const greeting = /^[\p{L}\p{M}’' -]+$/u.test(data.name) ? `Hi ${data.name},` : 'Hello,';
  const details = [
    ...choices(true),
    ...(data.note ? ['', 'Notes:', data.note] : []),
  ];
  const lead = {
    from: env.EMAIL_FROM, to: [env.LEAD_EMAIL],
    ...(data.method === 'email' ? { reply_to: data.contact } : {}),
    subject: `Flower request: ${item} for ${date}`,
    text: `${details.join('\n')}\n\nName: ${data.name}\nReply by: ${methodNames[data.method]}, ${data.contact}\nOpen: ${replyLink(data)}\n\nReference: ${data.key}`,
    ...(data.photo ? { attachments: [{ filename: 'example.jpg', content: data.photo, content_type: 'image/jpeg' }] } : {}),
  };
  // Only people who chose email gave us an address to confirm to. A stranger may have typed it, so it gets only choices, never free text.
  if (data.method !== 'email') return [lead];
  return [lead, {
    from: env.EMAIL_FROM, to: [data.contact], reply_to: site.email,
    subject: 'We received your flower request',
    text: `${greeting}\n\nThank you for your request. We’ll reply within ${site.replyTime} to confirm the design, price, and time. Nothing is final until then.\n\n${choices(false).join('\n')}\n\nNeed to change something? Just reply to this email.\n\n${site.businessName}`,
  }];
}

type Outcome = 'accepted' | 'changed' | 'unavailable';

export async function sendInquiryEmails(env: Env, data: Inquiry): Promise<Outcome> {
  const emails = inquiryEmails(env, data);
  if (!data.photo) return post(env, 'emails/batch', `flowers/inquiry/${data.key}`, emails);
  // Resend can’t attach files to a batch, so with a photo each email goes by itself, the owner’s first.
  const [lead, confirmation] = emails;
  const sent = await post(env, 'emails', `flowers/lead/${data.key}`, lead);
  // Once the owner has the request it counts as sent, even if the confirmation fails.
  if (sent === 'accepted' && confirmation) await post(env, 'emails', `flowers/confirmation/${data.key}`, confirmation);
  return sent;
}

async function post(env: Env, path: 'emails' | 'emails/batch', key: string, body: object | object[]): Promise<Outcome> {
  try {
    const response = await fetch(`https://api.resend.com/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        // Resend ignores a repeat of the same key, so a retry never sends twice.
        'Idempotency-Key': key,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(path === 'emails' ? 20_000 : 8000),
    });
    if (response.ok) {
      const result = await response.json<{ id?: unknown; data?: { id?: unknown }[] }>();
      const saved = Array.isArray(body) ? result.data ?? [] : [result];
      if (saved.length === (Array.isArray(body) ? body.length : 1) && saved.every(entry => typeof entry?.id === 'string' && entry.id)) return 'accepted';
    } else if (response.status === 409) {
      const result = await response.json<{ name?: string }>();
      if (result.name === 'invalid_idempotent_request') return 'changed';
    }
    console.error(JSON.stringify({ event: 'resend_failed', status: response.status }));
  } catch {
    // A timeout can follow acceptance. The next attempt repeats the same key and content.
    console.error(JSON.stringify({ event: 'resend_unreachable' }));
  }
  return 'unavailable';
}
