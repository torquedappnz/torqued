import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pricedJobs } from '../src/lib/jobPricing.js';

const fp = (high: number, extra: object = {}) => ({ high, partsLow: high - 100, partsHigh: high - 100, labourLow: 100, labourHigh: 100, labourHours: '1', ...extra });

test('a job is priced at what the customer is quoted', () => {
  const [job] = pricedJobs({ prices: { brakes_front_pads: fp(535) }, timingDrive: null });
  assert.equal(job.total, 535);
  assert.deepEqual(job.lines.map(l => l.amount), [435, 100]);
});

test('only the jobs this car is offered', () => {
  const data = { prices: { timing: fp(1225), timing_chain_full: fp(3275), differential: fp(352), water_pump: fp(1210) }, timingDrive: 'belt', differentialApplicable: false, waterPumpInDB: false };
  assert.deepEqual(pricedJobs(data).map(j => j.name), ['Cambelt']);
  assert.deepEqual(pricedJobs({ ...data, timingDrive: 'chain' }).map(j => j.id), ['timing_chain_full']);
});

test('the recommended water pump follows a cambelt or chain', () => {
  const data = { prices: { timing: fp(1225) }, timingDrive: 'belt', waterPumpRecommended: true, waterPump: { high: 700, partsHigh: 420, coolantHigh: 90, labourExtra: 190 } };
  assert.equal(pricedJobs(data).find(j => j.id === 'water_pump_addon')?.total, 700);
  assert.equal(pricedJobs({ ...data, prices: {} }).length, 0);
});
