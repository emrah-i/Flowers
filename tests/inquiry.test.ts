import { expect, it } from 'vitest';
import { inquiryEmails, replyLink } from '../src/server/notifications';
import { site } from '../src/shared/content';
import { validateInquiry, type Inquiry } from '../src/shared/inquiry';
import { inquiry } from './fixtures';

const env = { EMAIL_FROM: 'Flowers <hello@flowers.example>', LEAD_EMAIL: 'owner@flowers.example' };
const accept = (changes = {}): Inquiry => {
  const result = validateInquiry(inquiry(changes));
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.data;
};

it('needs a ZIP code only for delivery', () => {
  expect(accept({ zip: '99999' }).zip).toBe('');
  expect(accept({ receive: 'delivery', zip: '20850' }).zip).toBe('20850');
  expect(validateInquiry(inquiry({ receive: 'delivery' }))).toMatchObject({ ok: false, fields: { zip: expect.any(String) } });
});

it('names each field that needs fixing', () => {
  const result = validateInquiry(inquiry({ item: 'gold', date: '2020-01-01', name: ' ', contact: 'nope' }));
  expect(result).toMatchObject({ ok: false });
  expect(Object.keys((result as { fields: object }).fields)).toEqual(['item', 'date', 'name', 'contact']);
});

it('rejects unknown fields, wrong types and bad keys', () => {
  for (const value of [null, [], 'text', inquiry({ admin: 'yes' }), inquiry({ name: 5 }), inquiry({ key: '1' })]) expect(validateInquiry(value).ok).toBe(false);
});

it('sends the owner everything and lets them reply in one tap', () => {
  const [lead, confirmation, ...rest] = inquiryEmails(env, accept());
  expect(rest).toEqual([]);
  expect(lead).toMatchObject({ to: ['owner@flowers.example'], reply_to: 'ayse@example.com' });
  expect(lead.subject).toContain('Hand-Tied Bouquet');
  expect(lead.text).toContain('Blush and white, please');
  expect(confirmation).toMatchObject({ to: ['ayse@example.com'], reply_to: site.email });
  expect(confirmation.text).toContain('Hi Ayşe Demir,');
});

it('never repeats free text to an address a stranger typed', () => {
  const [, confirmation] = inquiryEmails(env, accept({ name: 'Win at http://spam.example', note: 'Click http://spam.example' }));
  expect(confirmation.text).not.toContain('spam.example');
  expect(confirmation.text).toMatch(/^Hello,/);
});

it('emails only the owner when the customer prefers a phone', () => {
  const data = accept({ method: 'whatsapp', contact: '+90 532 123 45 67' });
  expect(inquiryEmails(env, data)).toHaveLength(1);
  expect(replyLink(data)).toBe('https://wa.me/905321234567');
  expect(replyLink({ method: 'text', contact: '+13015550123' })).toBe('sms:+13015550123');
});
