import test from 'node:test';
import assert from 'node:assert/strict';
import { bnplOptions, widgetSubheadline } from '../src/lib/payments.js';
import { cleanDomain, contrast, slugify, textOn, validSlug } from '../src/lib/widget.js';
import { availableDays, nzInstant } from '../src/server/widgetRoutes.js';

const both = ['afterpay_clearpay', 'klarna'] as const;

test('Pay in 4 is only offered when it is allowed', () => {
  assert.equal(bnplOptions({ amountCents: 50_000, active: [...both] }).methods.length, 2);
  assert.match(bnplOptions({ amountCents: 400_001, active: [...both] }).note!, /up to \$4,000/);
  assert.deepEqual(bnplOptions({ amountCents: 50_000, business: true, active: [...both] }).methods, []);
  assert.deepEqual(bnplOptions({ amountCents: 50_000, deposit: true, active: [...both] }).methods, []);
  assert.deepEqual(bnplOptions({ amountCents: 50_000, active: [] }).methods, []);
});

test('the widget never claims what the workshop can’t do', () => {
  assert.equal(widgetSubheadline(null, [], true), 'Instant quotes');
  assert.equal(widgetSubheadline('Instant quotes, flexible payments', [], true), 'Instant quotes');
  assert.equal(widgetSubheadline('Instant quotes!', [], false), 'Book online in minutes');
  assert.equal(widgetSubheadline(null, ['klarna'], true), 'Instant quotes, flexible payments');
  assert.equal(widgetSubheadline('Family workshop since 1990', [], false), 'Family workshop since 1990');
});

test('addresses, colours and domains', () => {
  assert.equal(slugify('R.D. European Ltd!'), 'r-d-european-ltd');
  assert.ok(validSlug('rd-european') && !validSlug('a') && !validSlug('-x-'));
  assert.ok(contrast('#000000', '#ffffff') > 20);
  assert.equal(textOn('#ffee00'), '#000000');
  assert.equal(cleanDomain('https://www.example.co.nz/book'), 'www.example.co.nz');
  assert.equal(cleanDomain('*.wixsite.com'), '*.wixsite.com');
  assert.equal(cleanDomain('not a domain; script-src *'), null);
});

test('free days skip weekends, public holidays and shutdowns', () => {
  const days = availableDays('2026-12-23', [], [{ start_date: '2027-01-04', end_date: '2027-01-08' }]).map(d => d.date);
  assert.equal(days[0], '2026-12-24');
  for (const shut of ['2026-12-25', '2026-12-26', '2026-12-28', '2027-01-01', '2027-01-04', '2027-01-09']) assert.ok(!days.includes(shut), shut);
  assert.ok(days.includes('2026-12-29'));
  const hours = availableDays('2026-12-01', [{ day_of_week: 5, start_time: '09:00:00', end_time: '12:00:00' }], []);
  assert.equal(hours[0].date, '2026-12-05');
  assert.deepEqual(hours[0].times, ['09:00', '09:30', '10:00', '10:30', '11:00']);
});

test('New Zealand wall-clock times, summer and winter', () => {
  assert.equal(nzInstant('2026-12-21', '08:00'), '2026-12-20T19:00:00.000Z');
  assert.equal(nzInstant('2026-07-01', '08:00'), '2026-06-30T20:00:00.000Z');
});
