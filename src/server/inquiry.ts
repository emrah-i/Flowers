import { decode } from '../shared/design';
import { isPhoto } from '../shared/photo';
import { customItem, fieldNames, validateFields, type FieldErrors } from '../shared/inquiry';
import { clean, isUuid, normalizeContact, type Method } from '../shared/validate';

// Kept out of `shared` so the home page doesn’t download the designer’s whole menu.

export type Inquiry = {
  item: string; date: string; receive: 'pickup' | 'delivery'; zip: string;
  name: string; method: Method; contact: string; note: string;
  /** The designer’s code, only for `customItem`. */ design: string;
  /** An example, as a base64 JPEG. */ photo: string;
  key: string; token: string;
};

const allowed = new Set<string>([...fieldNames, 'design', 'photo', 'key', 'token', 'website']);

type Result = { ok: true; data: Inquiry } | { ok: false; message: string; fields?: FieldErrors };

export function validateInquiry(value: unknown): Result {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.entries(value).some(([name, item]) => !allowed.has(name) || typeof item !== 'string')) {
    return { ok: false, message: 'Send a valid request.' };
  }
  const input = value as Record<string, string>;
  const token = input.token ?? '';
  if (!isUuid(input.key ?? '') || token.length > 2048) return { ok: false, message: 'Refresh the page, then try again.' };
  const custom = input.item === customItem;
  if (custom ? !decode(input.design) : input.design) return { ok: false, message: 'That design didn’t come through. Refresh the page, then send it again.' };
  if (input.photo && !isPhoto(input.photo)) return { ok: false, message: 'We couldn’t read that photo. Remove it or choose another, then send again.' };
  const fields = validateFields(input);
  if (Object.keys(fields).length) return { ok: false, message: 'Check the highlighted fields.', fields };
  const method = input.method as Method;
  const receive = input.receive as Inquiry['receive'];
  return {
    ok: true,
    data: {
      item: input.item, date: input.date, receive, zip: receive === 'delivery' ? clean(input.zip) : '',
      name: clean(input.name), method, contact: normalizeContact(method, clean(input.contact))!, note: clean(input.note), design: custom ? input.design : '', photo: input.photo ?? '',
      key: input.key.toLowerCase(), token,
    },
  };
}
