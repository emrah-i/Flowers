import { requestItems } from './content';
import { clean, contactErrors, hasControl, isUpcoming, methods, normalizeContact, singleLine, type Method } from './validate';

export const fieldNames = ['item', 'date', 'receive', 'zip', 'name', 'method', 'contact', 'note'] as const;
export type FieldName = typeof fieldNames[number];
export type FieldErrors = Partial<Record<FieldName, string>>;
export const noteLimit = 1000;
/** Requests from the bouquet designer. It isn’t offered in the form’s own list. */
export const customItem = 'custom';

const items = new Set([...requestItems.map(item => item.id), customItem]);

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
