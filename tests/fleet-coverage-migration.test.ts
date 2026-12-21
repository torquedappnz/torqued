import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = 'supabase/migrations';
const sql090 = readFileSync(`${dir}/090_nz_fleet_coverage.sql`, 'utf8');
const earlier = readdirSync(dir).filter(f => f < '090').map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');

// Every fleet vehicle row: ('ID', 'Make', 'Model', 'Sub', 'Chassis', yf, yt, 'FAMILY', ...)
const rows = [...sql090.matchAll(/^\s+\('([A-Z0-9_]+)', '([^']+)', '((?:[^']|'')+)', '(?:[^']|'')*', '(?:[^']|'')*', (\d{4}), (\d{4}|NULL), '([A-Z0-9_]+)'/gm)];
const newFamilies = new Set([...sql090.matchAll(/SELECT '([A-Z0-9_]+)', '[^']+', manufacturer/g)].map(m => m[1]));

test('migration 090 adds hundreds of vehicles with unique ids', () => {
  assert.ok(rows.length > 400, `only parsed ${rows.length} rows`);
  const ids = rows.map(r => r[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('every vehicle points at a family that exists (earlier migration or this one)', () => {
  for (const r of rows) {
    const fam = r[6];
    assert.ok(newFamilies.has(fam) || earlier.includes(`'${fam}'`), `${r[1]} -> unknown family ${fam}`);
  }
});

test('year ranges are sane', () => {
  for (const r of rows) {
    const from = Number(r[4]), to = r[5] === 'NULL' ? 2100 : Number(r[5]);
    assert.ok(from >= 1900 && from <= to, `${r[1]} ${from}-${r[5]}`);
  }
});

test('the three makes Sri flagged are covered, with the registry spellings NZTA uses', () => {
  const makes = new Set(rows.map(r => r[2]));
  for (const m of ['Mercedes-Benz', 'Subaru', 'Suzuki']) assert.ok(makes.has(m), m);
  for (const spelling of ["'C-CLASS'", "'LEVORG'", "'GRAND VITARA'", "'LANDCRUISER'", "'CRV'", "'MARKX'"]) assert.ok(sql090.includes(spelling), spelling);
});

test('every new family copies fluids, schedule and job pricing from its source', () => {
  for (const f of newFamilies) {
    assert.match(sql090, new RegExp(`INSERT INTO public.engine_family_fluids[^;]*SELECT '${f}'`), `fluids for ${f}`);
    assert.match(sql090, new RegExp(`INSERT INTO public.service_schedule[^;]*SELECT '${f}'`), `schedule for ${f}`);
    assert.match(sql090, new RegExp(`INSERT INTO public.ef_parts_data[^;]*SELECT '${f}'`), `parts for ${f}`);
  }
});
