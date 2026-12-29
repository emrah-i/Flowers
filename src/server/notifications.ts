import { bouquets, price, requestItems, site } from '../shared/content';
import type { Inquiry } from '../shared/inquiry';
import { longDate } from '../shared/validate';
import type { Env } from './env';

const methodNames = { text: 'Text', whatsapp: 'WhatsApp', email: 'Email' };

/** A link that opens the reply in one tap. */
export function replyLink({ method, contact }: Pick<Inquiry, 'method' | 'contact'>) {
  if (method === 'whatsapp') return `https://wa.me/${contact.replace(/\D/g, '')}`;
  return method === 'text' ? `sms:${contact}` : `mailto:${contact}`;
}

export function inquiryEmails(env: Pick<Env, 'EMAIL_FROM' | 'LEAD_EMAIL'>, data: Inquiry) {
  const item = requestItems.find(entry => entry.id === data.item)!.name;
  const from = bouquets.find(entry => entry.id === data.item)?.from;
  const date = longDate(data.date);
  const choices = [
    `Flowers: ${item}${from ? ` (from ${price(from)})` : ''}`,
    `Needed on: ${date}`,
    data.receive === 'delivery' ? `Delivery to ZIP ${data.zip}` : 'Pickup',
  ];
  // The confirmation goes to an address a stranger typed, so it repeats only choices, never free text.
  const greeting = /^[\p{L}\p{M}’' -]+$/u.test(data.name) ? `Hi ${data.name},` : 'Hello,';
  const details = [
    ...choices,
    ...(data.note ? ['', 'Notes:', data.note] : []),
  ];
  const lead = {
    from: env.EMAIL_FROM, to: [env.LEAD_EMAIL],
    ...(data.method === 'email' ? { reply_to: data.contact } : {}),
    subject: `Flower request: ${item} for ${date}`,
    text: `${details.join('\n')}\n\nName: ${data.name}\nReply by: ${methodNames[data.method]}, ${data.contact}\nOpen: ${replyLink(data)}\n\nReference: ${data.key}`,
  };
  // Only people who chose email gave us an address to confirm to.
  if (data.method !== 'email') return [lead];
  return [lead, {
    from: env.EMAIL_FROM, to: [data.contact], reply_to: site.email,
    subject: 'We received your flower request',
    text: `${greeting}\n\nThank you for your request. We’ll reply within ${site.replyTime} to confirm the design, price, and time. Nothing is final until then.\n\n${choices.join('\n')}\n\nNeed to change something? Just reply to this email.\n\n${site.businessName}`,
  }];
}

export async function sendInquiryEmails(env: Env, data: Inquiry): Promise<'accepted' | 'changed' | 'unavailable'> {
  const emails = inquiryEmails(env, data);
  try {
    const response = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        // Resend ignores a repeat of the same key, so a retry never sends twice.
        'Idempotency-Key': `flowers/inquiry/${data.key}`,
      },
      body: JSON.stringify(emails),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const result = await response.json<{ data?: { id?: unknown }[] }>();
      if (result.data?.length === emails.length && result.data.every(entry => typeof entry?.id === 'string' && entry.id)) return 'accepted';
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
