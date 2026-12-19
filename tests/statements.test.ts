import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStatement, dueFor, twentiethAfter, worthSending, type Charge } from '../src/lib/statements.js';
import { chargesFor } from '../src/server/statementRoutes.js';

const terms = { payment_terms: 'month_20th' };
const charge = (ref: string, chargedOn: string, amount: number, payments: [string, number][] = []): Charge =>
  ({ ref, rego: 'DEMO01', chargedOn, amount, due: dueFor(terms, chargedOn), payments: payments.map(([date, a]) => ({ date, amount: a, method: 'bank_transfer' })) });
const jobs = [
  charge('OLD', '2026-10-10', 300),                                               // never paid: overdue
  charge('NOV', '2026-11-05', 200, [['2026-12-03', 200]]),                        // paid this month
  charge('DEC1', '2026-12-02', 115.1, [['2026-12-10', 15.1]]),                    // part paid
  charge('DEC2', '2026-12-15', 500, [['2026-11-20', 100]]),                       // deposit paid earlier
  charge('JAN', '2027-01-04', 999),                                               // after the period
];

test('a month’s statement adds up', () => {
  const s = buildStatement(jobs, terms, '2026-12', '2027-01-01');
  assert.equal(s.start, '2026-12-01');
  assert.equal(s.end, '2026-12-31');
  assert.equal(s.issued, '2027-01-01');
  assert.equal(s.payBy, '2027-01-20', 'the 20th of the month the statement is sent');
  assert.equal(s.opening, 500);                                                   // 300 + 200
  assert.equal(s.charged, 615.1);
  assert.equal(s.paid, 315.1);                                                    // 200 + 15.10 + the 100 deposit
  assert.equal(s.closing, 800);
  assert.equal(s.closing, Math.round((s.opening + s.charged - s.paid) * 100) / 100);
  assert.equal(s.lines.at(-1)!.balance, s.closing);
  assert.equal(s.overdue, 300);
  assert.deepEqual(s.outstanding.map(o => [o.ref, o.remaining]), [['OLD', 300], ['DEC1', 100], ['DEC2', 400]]);
});

test('this month so far stops at today', () => {
  const s = buildStatement(jobs, terms, '2026-12', '2026-12-05');
  assert.equal(s.end, '2026-12-05');
  assert.equal(s.issued, '2026-12-05');
  assert.equal(s.charged, 115.1);
  assert.equal(s.closing, 415.1);                                                 // 500 - 200 + 115.10
  assert.equal(s.payBy, '2027-01-20');
});

test('the 20th, unless something else was agreed', () => {
  assert.equal(twentiethAfter('2026-12-31'), '2027-01-20');
  assert.equal(dueFor({ payment_terms: 'cash' }, '2026-11-03'), '2026-12-20');
  assert.equal(dueFor({ payment_terms: 'custom_date', due_date: '2027-03-31' }, '2026-11-03'), '2027-03-31');
  assert.equal(dueFor({ payment_terms: 'claim' }, '2026-11-03'), null);
  assert.equal(buildStatement(jobs, { payment_terms: 'custom_date', due_date: '2027-03-31' }, '2026-12', '2027-01-01').payBy, '2027-03-31');
  assert.equal(buildStatement(jobs, { payment_terms: 'claim' }, '2026-12', '2027-01-01').payBy, null);
});

test('nothing owing and nothing happening isn’t emailed', () => {
  const paid = [charge('A', '2026-10-01', 50, [['2026-10-02', 50]])];
  assert.equal(worthSending(buildStatement(paid, terms, '2026-12', '2027-01-01')), false);
  assert.equal(worthSending(buildStatement(jobs, terms, '2026-12', '2027-01-01')), true);
});

test('which jobs a business account owes for', () => {
  const account = { id: 'acc', email: 'Accounts@Example.test', phone: '03 000 0001', payment_terms: 'month_20th' };
  const summary = (r: any) => ({ total: r.total, accountShare: r.share ?? r.total, payments: r.quote_items.meta.payments || [] });
  const row = (id: string, extra: any, meta: any = {}) => ({ id, status: 'completed', completed_at: '2026-12-10T02:00:00Z', total: 100, is_cold_quote: true, quote_items: { meta }, ...extra });
  const got = chargesFor(account, [
    row('billed-part', { share: 60 }, { billTo: { accountId: 'acc' }, payments: [{ amount: 40, payer: 'customer', at: '2026-12-11T00:00:00Z' }, { amount: 10, payer: 'account', at: '2026-12-11T00:00:00Z' }] }),
    row('own-email', { email: 'accounts@example.test' }),
    row('own-phone', { customer_phone: '+64 3 000 0001' }),
    row('someone-else', { email: 'other@example.test' }),
    row('billed-to-insurer', { email: 'accounts@example.test' }, { billTo: { accountId: 'insurer' } }),
    row('cancelled', { email: 'accounts@example.test', status: 'cancelled' }),
    row('only-a-quote', { email: 'accounts@example.test', status: 'booked', completed_at: null }),
    row('online-prepaid', { email: 'accounts@example.test', is_cold_quote: false }),
  ], summary);
  assert.deepEqual(got.map(c => c.ref), ['INV-LED-PART', 'INV-WN-EMAIL', 'INV-WN-PHONE']);
  assert.equal(got[0].amount, 60);
  assert.deepEqual(got[0].payments.map(p => p.amount), [10]);
});

test('credit on the account pays the oldest invoices first and can leave it in credit', () => {
  const s = buildStatement(jobs, terms, '2026-12', '2027-01-01', [{ date: '2026-12-20', amount: 350, method: 'bank_transfer' }]);
  assert.equal(s.closing, 450);                                                   // 800 - 350
  assert.equal(s.overdue, 0, 'the old invoice is covered');
  assert.deepEqual(s.outstanding.map(o => [o.ref, o.remaining]), [['DEC1', 50], ['DEC2', 400]]);
  const over = buildStatement(jobs, terms, '2026-12', '2027-01-01', [{ date: '2026-09-01', amount: 1000, method: 'cash' }]);
  assert.equal(over.opening, -500);
  assert.equal(over.closing, -200);
  assert.equal(over.payBy, null);
  assert.deepEqual(over.outstanding, []);
  assert.equal(worthSending(over), true);
});

test('a job billed to an account leaves its driver only the excess', () => {
  const account = { id: 'acc', email: 'accounts@example.test', payment_terms: 'month_20th' };
  const driver = { id: 'drv', email: 'driver@example.test', payment_terms: 'cash' };
  const summary = (r: any) => ({ total: 822, accountShare: r.share, payments: r.quote_items.meta.payments || [] });
  const job = (share: number, payments: any[] = []) => [{ id: 'j1', status: 'completed', completed_at: '2026-12-10T02:00:00Z', is_cold_quote: true, email: 'driver@example.test', share,
    quote_items: { meta: { billTo: { accountId: 'acc' }, payments } } }];
  assert.deepEqual(chargesFor(driver, job(822), summary), [], 'billed in full: the driver owes nothing');
  assert.equal(chargesFor(account, job(822), summary)[0].amount, 822);
  const split = job(700, [{ amount: 122, payer: 'customer', at: '2026-12-11T00:00:00Z' }, { amount: 50, payer: 'account', at: '2026-12-11T00:00:00Z' }]);
  const [excess] = chargesFor(driver, split, summary);
  assert.equal(excess.amount, 122);
  assert.deepEqual(excess.payments.map(p => p.amount), [122]);
  assert.deepEqual(chargesFor(account, split, summary)[0].payments.map(p => p.amount), [50]);
});
