import { describe, expect, it } from 'vitest';
import { clean, isUpcoming, longDate, normalizeContact, normalizePhone } from '../src/shared/validate';

describe('phone numbers', () => {
  it('accepts common US formats', () => {
    for (const value of ['(301) 555-0123', '301-555-0123', '301.555.0123', '+1 301 555 0123', '13015550123']) {
      expect(normalizePhone(value, false)).toBe('+13015550123');
    }
  });
  it('rejects incomplete numbers and letters', () => {
    for (const value of ['', '555-0123', '301555012', '1015550123', 'call me', '+1 301 555 012']) expect(normalizePhone(value, false)).toBeUndefined();
  });
  it('accepts international numbers for WhatsApp only', () => {
    expect(normalizeContact('whatsapp', '+90 532 123 45 67')).toBe('+905321234567');
    expect(normalizeContact('text', '+90 532 123 45 67')).toBeUndefined();
  });
});

it('normalizes email and rejects broken addresses', () => {
  expect(normalizeContact('email', 'Ayse@Example.com')).toBe('ayse@example.com');
  for (const value of ['ayse', 'ayse@example', 'a b@example.com', 'ayse@example.com\nBcc: x@example.com']) expect(normalizeContact('email', value)).toBeUndefined();
});

it('accepts only real dates that are still ahead', () => {
  const now = Date.parse('2027-05-10T15:00:00Z');
  expect(isUpcoming('2027-05-10', now)).toBe(true);
  expect(isUpcoming('2027-05-09', now)).toBe(true); // still "today" further west
  expect(isUpcoming('2027-05-08', now)).toBe(false);
  expect(isUpcoming('2027-02-30', now)).toBe(false);
  expect(isUpcoming('2031-05-10', now)).toBe(false);
  expect(isUpcoming('soon', now)).toBe(false);
});

it('keeps Turkish letters and writes dates without a time zone shift', () => {
  expect(clean('  Ayşe Gül İğde  ')).toBe('Ayşe Gül İğde');
  expect(longDate('2027-06-12')).toBe('Saturday, June 12, 2027');
});
