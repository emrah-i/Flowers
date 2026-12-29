import { requestItems } from './content';
import { clean, contactErrors, hasControl, isUpcoming, isUuid, methods, normalizeContact, singleLine, type Method } from './validate';

export const fieldNames = ['item', 'date', 'receive', 'zip', 'name', 'method', 'contact', 'note'] as const;
export type FieldName = typeof fieldNames[number];
export type FieldErrors = Partial<Record<FieldName, string>>;
export const noteLimit = 1000;

export type Inquiry = {
  item: string; date: string; receive: 'pickup' | 'delivery'; zip: string;
  name: string; method: Method; contact: string; note: string;
  key: string; token: string;
};

const items = new Set(requestItems.map(item => item.id));
const allowed = new Set<string>([...fieldNames, 'key', 'token', 'website']);

export function validateFields(input: Partial<Record<FieldName, string>>): FieldErrors {
  const value = (name: FieldName) => clean(input[name]);
  const errors: FieldErrors = {};
  if (!items.has(value('item'))) errors.item = 'Choose what you’d like';
  if (!isUpcoming(value('date'))) errors.date = 'Choose an upcoming date';
  if (!['pickup', 'delivery'].includes(value('receive'))) errors.receive = 'Choose pickup or delivery';
  if (value('receive') === 'delivery' && !/^\d{5}$/.test(value('zip'))) errors.zip = 'Enter the 5-digit ZIP code we’re delivering to';
  if (!value('name') || !singleLine(value('name'), 100)) errors.name = 'Enter your name';
  const method = value('method') as Method;
  if (!methods.includes(method)) errors.method = 'Choose how we should reply';
  else if (!normalizeContact(method, value('contact'))) errors.contact = contactErrors[method];
  if (value('note').length > noteLimit) errors.note = `Keep this under ${noteLimit.toLocaleString('en-US')} characters`;
  else if (hasControl(value('note'))) errors.note = 'Remove the unusual characters';
  return errors;
}

type Result = { ok: true; data: Inquiry } | { ok: false; message: string; fields?: FieldErrors };

export function validateInquiry(value: unknown): Result {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.entries(value).some(([name, item]) => !allowed.has(name) || typeof item !== 'string')) {
    return { ok: false, message: 'Send a valid request.' };
  }
  const input = value as Record<string, string>;
  const token = input.token ?? '';
  if (!isUuid(input.key ?? '') || token.length > 2048) return { ok: false, message: 'Refresh the page, then try again.' };
  const fields = validateFields(input);
  if (Object.keys(fields).length) return { ok: false, message: 'Check the highlighted fields.', fields };
  const method = input.method as Method;
  const receive = input.receive as Inquiry['receive'];
  return {
    ok: true,
    data: {
      item: input.item, date: input.date, receive, zip: receive === 'delivery' ? clean(input.zip) : '',
      name: clean(input.name), method, contact: normalizeContact(method, clean(input.contact))!, note: clean(input.note),
      key: input.key.toLowerCase(), token,
    },
  };
}
