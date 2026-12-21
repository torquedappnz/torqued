import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RATES, allOptions, claimSplit, classifyCar, claimableFrom, endDate, mergeRates, paymentSchedule, premiumFor, serviceEvidence } from '../src/lib/mbi.js';

const now = new Date('2026-12-22T00:00:00Z');

test('a hybrid Corolla is tier 1 with the hybrid loading', () => {
  const c = classifyCar({ make: 'Toyota', model: 'Corolla', variant: 'Hybrid 1.8P/CVT', year: 2019, fuel: 'Petrol Hybrid', odometer: 80000 }, DEFAULT_RATES, now);
  assert.equal(c.tier, 1); assert.equal(c.hybrid, true); assert.equal(c.turbo, false); assert.equal(c.european, false);
  assert.equal(c.eligible, true);
  const base = premiumFor({ tier: 1, hybrid: false }, 250, 1);
  const hyb = premiumFor(c, 250, 1);
  assert.equal(base.total, 590);
  assert.equal(hyb.total, 649);
  assert.ok(hyb.lines.some(l => l.label === 'Hybrid loading' && l.amount === 59));
});

test('Audi, Volkswagen, other Europeans and turbos are tier 2', () => {
  const t = (car: any) => classifyCar({ year: 2018, ...car }, DEFAULT_RATES, now);
  assert.equal(t({ make: 'Audi', model: 'A3' }).tier, 2);
  assert.equal(t({ make: 'Volkswagen', model: 'Golf', variant: 'TSI 110kW' }).tier, 2);
  assert.equal(t({ make: 'Skoda', model: 'Octavia' }).european, true);
  assert.equal(t({ make: 'Mercedes-Benz', model: 'C200' }).tier, 2);
  assert.equal(t({ make: 'Subaru', model: 'WRX' }).turbo, true);
  assert.equal(t({ make: 'Ford', model: 'Focus', variant: 'EcoBoost' }).tier, 2);
  assert.equal(t({ make: 'Toyota', model: 'Hilux', fuel: 'Diesel' }).turbo, true, 'a diesel is a turbo');
  assert.equal(t({ make: 'Mazda', model: 'Demio', fuel: 'Petrol' }).tier, 1);
  assert.equal(t({ make: 'Suzuki', model: 'Swift' }).tier, 1);
});

test('who is not covered: commercial, electric, too old, too many km', () => {
  const c = (car: any) => classifyCar({ make: 'Toyota', model: 'Corolla', year: 2018, ...car }, DEFAULT_RATES, now);
  assert.equal(c({}).eligible, true);
  assert.equal(c({ use: 'commercial' }).eligible, false);
  assert.match(c({ use: 'commercial' }).blockers[0], /private cars only/);
  assert.equal(c({ make: 'Tesla', model: 'Model 3' }).eligible, false);
  assert.equal(c({ year: 2008 }).eligible, false);
  assert.equal(c({ odometer: 250000 }).eligible, false);
  assert.equal(c({ make: 'Toyota', model: 'Prius', fuel: 'Petrol Hybrid' }).electric, false, 'a hybrid is not an EV');
});

test('premiums step down with the higher excess and the longer term', () => {
  const c = { tier: 2 as const, hybrid: false };
  const a = premiumFor(c, 250, 1), b = premiumFor(c, 500, 1), t3 = premiumFor(c, 250, 3);
  assert.equal(a.total, 890);
  assert.ok(b.total < a.total);
  assert.ok(t3.perYear < a.perYear);
  assert.equal(t3.total, Math.round(t3.perYear * 3 * 100) / 100);
  assert.equal(allOptions(c).length, 6);
});

test('ways of paying', () => {
  const o = premiumFor({ tier: 1, hybrid: false }, 250, 2);
  assert.deepEqual(paymentSchedule(o, 'lump'), { today: o.total, count: 1, every: 'once', total: o.total });
  const m = paymentSchedule(o, 'monthly');
  assert.equal(m.count, 24);
  assert.ok(m.total > o.total, 'monthly costs more than a lump sum');
  assert.equal(paymentSchedule(o, 'afterpay').count, 4);
});

test('claim split: $2,000 repair, $400 excess', () => {
  const s = claimSplit(2000, 400);
  assert.equal(s.insurerPays, 1600); assert.equal(s.customerPays, 400);
  assert.equal(claimSplit(300, 500).insurerPays, 0, 'repair below the excess: the customer pays all');
  const capped = claimSplit(9000, 500, 5000);
  assert.equal(capped.insurerPays, 5000); assert.equal(capped.customerPays, 4000); assert.equal(capped.overLimit, 3500);
  const part = claimSplit(2000, 250, 5000, 1200);
  assert.equal(part.insurerPays, 1200); assert.equal(part.customerPays, 800);
  assert.equal(part.insurerPays + part.customerPays, part.repairTotal);
});

test('service evidence finds the gaps the underwriter would argue about', () => {
  const opts = { since: '2026-01-01', asOf: '2026-12-22', months: 12, km: 15000 };
  const good = serviceEvidence([
    { date: '2025-09-01', mileage: 60000, work: 'Service', provider: 'A' },
    { date: '2026-06-10', mileage: 68000, work: 'Service', provider: 'A' },
  ], opts);
  assert.equal(good.compliant, true); assert.equal(good.lastService, '2026-06-10'); assert.equal(good.gaps.length, 0);
  const late = serviceEvidence([{ date: '2025-01-05', mileage: 50000, work: 'Service' }], opts);
  assert.equal(late.compliant, false);
  assert.equal(late.gaps.length, 1, 'nothing since the one before the policy began');
  const far = serviceEvidence([{ date: '2026-02-01', mileage: 40000 }, { date: '2026-09-01', mileage: 60000 }], { ...opts, since: '2026-01-01' });
  assert.equal(far.gaps[0].km, 20000);
  assert.equal(serviceEvidence([], opts).compliant, false);
  assert.match(serviceEvidence([], opts).summary, /No service history/);
});

test('dates and stored rates', () => {
  assert.equal(endDate('2026-12-22', 1), '2027-12-21');
  assert.equal(endDate('2026-12-22', 3), '2029-12-21');
  assert.equal(claimableFrom('2026-12-22', 30), '2027-01-21');
  const r = mergeRates({ perYear: { 1: 700 }, claimLimit: '6000', hybridLoading: 'x' });
  assert.equal(r.perYear[1], 700); assert.equal(r.perYear[2], DEFAULT_RATES.perYear[2]);
  assert.deepEqual(r.claimLimit, { 1: 6000, 2: 6000 }, 'one figure from an older rate card applies to both plans'); assert.equal(r.hybridLoading, DEFAULT_RATES.hybridLoading);
  assert.deepEqual(mergeRates(null), DEFAULT_RATES);
});
