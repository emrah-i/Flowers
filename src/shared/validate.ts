export const methods = ['text', 'whatsapp', 'email'] as const;
export type Method = typeof methods[number];

const control = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const emailAddress = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const day = 86_400_000;

export const clean = (value: unknown) => typeof value === 'string' ? value.trim().normalize('NFC').replace(/\r\n?/g, '\n') : '';
export const isUuid = (value: string) => uuid.test(value);
export const hasControl = (value: string) => control.test(value);
export const singleLine = (value: string, max: number) => value.length <= max && !/[\n\t]/.test(value) && !control.test(value);

/** Returns digits with a leading +, or undefined. US numbers may omit the country code. */
export function normalizePhone(value: string, international: boolean) {
  if (value.length > 30 || !/^\+?[\d ().-]+$/.test(value)) return;
  const digits = value.replace(/\D/g, '');
  if (!value.startsWith('+')) {
    if (digits.length === 10) return /^[2-9]/.test(digits) ? `+1${digits}` : undefined;
    return digits.length === 11 && digits.startsWith('1') ? `+${digits}` : undefined;
  }
  if (digits.startsWith('1')) return digits.length === 11 ? `+${digits}` : undefined;
  return international && digits.length >= 8 && digits.length <= 15 ? `+${digits}` : undefined;
}

export function normalizeContact(method: Method, value: string) {
  if (method === 'email') {
    const email = value.toLowerCase();
    return email.length <= 254 && emailAddress.test(email) ? email : undefined;
  }
  return normalizePhone(value, method === 'whatsapp');
}

export const contactErrors: Record<Method, string> = {
  text: 'Enter a 10-digit phone number',
  whatsapp: 'Enter your WhatsApp number, with the country code if it isn’t US',
  email: 'Enter an email address like name@example.com',
};

/** True for a real calendar date from yesterday (time zones) up to three years out. */
export function isUpcoming(value: string, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value)
    && time >= Math.floor(now / day) * day - day && time <= now + 3 * 366 * day;
}

export const longDate = (value: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
