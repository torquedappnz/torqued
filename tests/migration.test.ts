import test from 'node:test';
import { mergeImported } from '../src/lib/migration/merge.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { zipSync, strToU8 } from 'fflate';
import { readUpload, parseCsv, decodeText } from '../src/lib/migration/parse.js';
import { detectCategory, autoMap, missingRequired } from '../src/lib/migration/sources/mechanicdesk/detect.js';
import * as n from '../src/lib/migration/normalise.js';
import { planImport } from '../src/lib/migration/validate.js';
import type { Category, Table } from '../src/lib/migration/types.js';

const dir = 'fixtures/mechanicdesk/synthetic';
const tables: Table[] = fs.readdirSync(dir).flatMap(file => readUpload(file, fs.readFileSync(`${dir}/${file}`)).map(s => {
  const category = detectCategory(s.name, s.headers) as Category;
  return { category, headers: s.headers, rows: s.rows, mapping: autoMap(s.headers, category) };
}));
const all = () => planImport(tables, { start: null, end: null });
const rec = (plan: ReturnType<typeof all>, c: Category, find: (d: any) => boolean) => plan.records.find(r => r.category === c && find(r.data))!;

test('detects every fixture file and maps its required columns', () => {
  assert.deepEqual(tables.map(t => t.category).sort(), ['customers', 'inventory', 'invoice_items', 'invoices', 'job_types', 'jobs', 'vehicles']);
  for (const t of tables) assert.deepEqual(missingRequired(t.category, t.mapping), [], t.category);
  assert.equal(detectCategory('Emails.csv', ['To', 'Subject']), 'ignore');
  assert.equal(detectCategory('export.csv', ['Rego', 'Make', 'Model', 'VIN']), 'vehicles');
});

test('CSV: quotes, commas, semicolons, BOM and Windows-1252', () => {
  assert.deepEqual(parseCsv('a,b\n"x,1","say ""hi"""\r\n'), [['a', 'b'], ['x,1', 'say "hi"']]);
  assert.deepEqual(parseCsv('a;b\n1;2'), [['a', 'b'], ['1', '2']]);
  assert.equal(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])), 'a');
  assert.equal(decodeText(new Uint8Array([0x93, 0x61, 0x94])), '“a”');
});

test('normalises phones, plates, NZ dates and money', () => {
  assert.equal(n.phone('021 000 0001'), '+64210000001');
  assert.equal(n.phone('+64 (0)3 000 0002'), '+6430000002');
  assert.equal(n.phone('123'), null);
  assert.equal(n.rego('dem 001'), 'DEM001');
  assert.equal(n.date('03/02/2026'), '2026-02-03');
  assert.equal(n.date('2026-02-03 14:00'), '2026-02-03');
  assert.equal(n.date('3 Feb 2026'), '2026-02-03');
  assert.equal(n.date('31/13/2026'), null);
  assert.equal(n.cents('$1,189.75'), 118975);
  assert.equal(n.cents('(20.00)'), -2000);
  assert.equal(n.cents('free'), null);
});

test('links customers, vehicles, jobs, invoices and lines', () => {
  const plan = all();
  const alex = rec(plan, 'customers', d => d.email === 'alex@example.test');
  assert.equal(plan.counts.customers, 3, 'Alex listed twice is one; Jordan shares a phone but stays separate');
  assert.equal(rec(plan, 'vehicles', d => d.rego === 'DEMO01').links.customer, alex.key);
  const job = rec(plan, 'jobs', d => d.number === 'J100');
  const inv = rec(plan, 'invoices', d => d.number === 'INV1');
  assert.equal(inv.links.job, job.key);
  assert.equal(inv.data.total_cents, 18975);
  assert.equal(plan.records.filter(r => r.category === 'invoice_items' && r.links.invoice === inv.key).length, 2);
  assert.equal(rec(plan, 'customers', d => d.company === 'Example Couriers Ltd').data.account_type, 'business');
  assert.equal(rec(plan, 'job_types', d => d.name === 'Warrant of Fitness').data.duration_minutes, 45);
});

test('reports problems', () => {
  const got = Object.fromEntries(all().warnings.map(w => [w.code, w.count]));
  assert.equal(got.duplicate_customer, 1);
  assert.equal(got.merged_in_file, 1);
  assert.equal(got.vehicle_no_customer, 1);
  assert.equal(got.bad_rego, 1);
  assert.equal(got.invoice_no_job, 1);
  assert.equal(got.bad_date, 1);
  assert.equal(got.items_no_invoice, 1);
});

test('the date range limits history, never customers or vehicles', () => {
  const plan = planImport(tables, { start: '2025-01-01', end: '2026-05-31' });
  assert.equal(plan.counts.customers, 3);
  assert.equal(plan.counts.vehicles, 4);
  assert.deepEqual(plan.records.filter(r => r.category === 'invoices').map(r => r.data.number), ['INV1']);
  assert.equal(plan.counts.invoice_items, 2, 'lines go with their invoice');
  assert.equal(plan.outsideRange, 4);
});

test('reads xlsx (shared strings, date cells) inside a zip', () => {
  const xlsx = zipSync({
    'xl/workbook.xml': strToU8('<workbook><sheets><sheet name="Jobs" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8('<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'),
    'xl/styles.xml': strToU8('<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>'),
    'xl/sharedStrings.xml': strToU8('<sst><si><t>Job Number</t></si><si><t>Date In</t></si><si><r><t>A&amp;</t></r><r><t>1</t></r></si></sst>'),
    'xl/worksheets/sheet1.xml': strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" s="1"><v>46056</v></c></row></sheetData></worksheet>'),
  });
  const [sheet] = readUpload('export.zip', zipSync({ 'data/Jobs.xlsx': xlsx }));
  assert.deepEqual(sheet.headers, ['Job Number', 'Date In']);
  assert.deepEqual(sheet.rows, [['A&1', '2026-02-03']]);
  assert.throws(() => readUpload('old.xls', new Uint8Array()), /CSV/);
});

test('a job and its invoice reach the same car and owner', () => {
  const plan = all();
  const car = rec(plan, 'vehicles', d => d.rego === 'DEMO01');
  assert.equal(rec(plan, 'jobs', d => d.number === 'J100').links.vehicle, car.key);
  assert.equal(rec(plan, 'invoices', d => d.number === 'INV1').links.customer, car.links.customer);
});

test('imported people join the customer list once', () => {
  const list: any[] = [{ name: 'Alex Sample', email: 'alex@example.test', phone: '021 000 0001', regos: ['DEMO01'] }];
  mergeImported(list, [
    { id: 'a', name: 'Alex Sample', email: 'alex@example.test', phone: '+64210000001', account_type: 'individual' },
    { id: 'b', name: 'Priya Example', company: 'Example Couriers Ltd', phone: '+64210000002', account_type: 'business' },
    { id: 'c', name: 'Sam Other', phone: '+64210000001', account_type: 'individual' },
  ], [{ customer_id: 'a', rego: 'DEMO02' }, { customer_id: 'b', rego: 'DEMO03' }, { customer_id: null, rego: 'LOOSE1' }]);
  assert.deepEqual(list.map(c => c.name), ['Alex Sample', 'Priya Example', 'Sam Other'], 'a shared phone with another name is another person');
  assert.deepEqual(list[0].regos, ['DEMO01', 'DEMO02']);
  assert.equal(list[0].importedId, 'a');
  assert.equal(list[1].phone, '0210000002');
  assert.equal(list[1].business, true);
});
