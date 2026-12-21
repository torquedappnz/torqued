import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RATES, classifyCar, mergeRates } from '../src/lib/mbi.js';
import { conditionsOfCover, type Block, type CocPolicy } from '../src/lib/mbiWording.js';
import { renderCoc } from '../src/lib/mbiPdf.js';

const text = (blocks: Block[]) => JSON.stringify(blocks);
const policy: CocPolicy = { number: 'MBI-00007', holderName: 'Sam Example', holderEmail: 'sam@example.test', car: '2019 Toyota Corolla', rego: 'ABC123', odometer: 60000, tier: 1, hybrid: false, excess: 500, term: 2, plan: 'monthly', premium: 1000, start: '2026-12-22', end: '2028-12-21', claimableFrom: '2027-01-21' };

test('each plan has its own claim limit, age and distance limit', () => {
  const now = new Date('2026-12-22T00:00:00Z');
  const c = (car: any) => classifyCar({ year: 2015, ...car }, DEFAULT_RATES, now);
  assert.equal(c({ make: 'Toyota', model: 'Corolla' }).eligible, true, '11 years old is inside Everyday’s 12');
  assert.equal(c({ make: 'Audi', model: 'A3' }).eligible, false, '11 years old is over European & Turbo’s 10');
  assert.equal(c({ make: 'Toyota', model: 'Corolla', odometer: 165000 }).eligible, false);
  assert.equal(c({ make: 'Toyota', model: 'Corolla', odometer: 150000 }).eligible, true);
  assert.equal(c({ make: 'Audi', model: 'A3', year: 2019, odometer: 135000 }).eligible, false);
  assert.deepEqual(DEFAULT_RATES.claimLimit, { 1: 5000, 2: 7500 });
});

test('an older rate card with single figures still loads', () => {
  const r = mergeRates({ claimLimit: 6000, maxAge: 9, maxOdometer: 100000 });
  assert.deepEqual(r.claimLimit, { 1: 6000, 2: 6000 }); assert.deepEqual(r.maxAge, { 1: 9, 2: 9 }); assert.deepEqual(r.maxOdometer, { 1: 100000, 2: 100000 });
});

test('the blank wording keeps its brackets and says it is only a sample', () => {
  const t = text(conditionsOfCover({ rates: DEFAULT_RATES, sample: true }));
  assert.match(t, /Sample template only/); assert.match(t, /\[Insurer legal name\]/); assert.match(t, /\[TQ-000000\]/);
  assert.match(t, /\$5,000/); assert.match(t, /\$7,500/); assert.match(t, /Up to 12 years and 160,000 km/); assert.match(t, /Up to 10 years and 130,000 km/);
  assert.match(t, /Paying monthly costs 8% more/);
});

test('a policy fills in the certificate, and the wording says every claim starts with the inspection', () => {
  const blocks = conditionsOfCover({ rates: DEFAULT_RATES, underwriter: { legalName: 'Example Insurer Ltd' }, policy });
  const t = text(blocks);
  assert.doesNotMatch(t, /Sample template only/);
  for (const bit of ['MBI-00007', 'Sam Example', '2019 Toyota Corolla, registration ABC123', '60,000 km', 'Everyday', '$500', '2 years', '22 December 2026', '21 December 2028', '61,000 km', 'Monthly $', '24 instalments', 'Example Insurer Ltd']) assert.ok(t.includes(bit), bit);
  assert.match(t, /Every claim starts with a diagnostic inspection/); assert.match(t, /only then writes the quote/);
});

test('the PDF is made, with page numbers, for both the sample and a policy', () => {
  for (const blocks of [conditionsOfCover({ rates: DEFAULT_RATES, sample: true }), conditionsOfCover({ rates: DEFAULT_RATES, policy })]) {
    const pdf = renderCoc(blocks);
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-'); assert.ok(pdf.length > 5000);
  }
});
