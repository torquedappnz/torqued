import test from 'node:test';
import assert from 'node:assert/strict';
import { awaitingPayment } from '../src/lib/bookingState.js';

const online = { is_cold_quote: false, status: 'pending_payment', payment_status: 'pending', total_price: 189 };

test('an unpaid online booking is waiting, so the workshop doesn’t see it', () => {
  assert.equal(awaitingPayment(online), true);
  assert.equal(awaitingPayment({ ...online, status: 'booked', payment_status: 'awaiting_approval' }), true);
  assert.equal(awaitingPayment({ ...online, status: 'pending', payment_status: null }), true);
});

test('everything else reaches the workshop', () => {
  assert.equal(awaitingPayment({ ...online, payment_status: 'confirmed', status: 'booked' }), false);
  assert.equal(awaitingPayment({ ...online, payment_status: 'partially_paid' }), false);
  assert.equal(awaitingPayment({ ...online, total_price: 0 }), false, 'a quote request');
  assert.equal(awaitingPayment({ ...online, is_cold_quote: true }), false, 'the workshop’s own');
  assert.equal(awaitingPayment({ ...online, status: 'in_progress' }), false);
  assert.equal(awaitingPayment({ ...online, status: 'quoted' }), false);
  assert.equal(awaitingPayment({ ...online, quoted_price: 250 }), false, 'already quoted by them');
  assert.equal(awaitingPayment({ ...online, quote_items: { draft: { total: 1 } } }), false);
});
