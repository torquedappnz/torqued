// Turns mapped rows into records that point at each other: vehicle → customer, job → vehicle,
// invoice → job, line → invoice.
import { CATEGORIES, type Category, type Rec, type Table, type WarningCode } from './types.js';
import { customerIndex, type Person } from './dedupe.js';
import * as n from './normalise.js';

const hash = (s: string) => {   // short stable id for rows that have none of their own
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b ^ s.charCodeAt(i), 0x85ebca6b); }
  return 'h' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
};

export function buildRecords(tables: Table[]): { records: Rec[]; skipped: { category: Category; row: number; code: WarningCode }[] } {
  const records: Rec[] = [];
  const skipped: { category: Category; row: number; code: WarningCode }[] = [];
  const seen = new Map<string, Rec>();
  const customerBy = { id: new Map<string, string>(), email: new Map<string, string>(), phone: new Map<string, string>(), name: new Map<string, string | null>() };
  const vehicleBy = { id: new Map<string, string>(), rego: new Map<string, string>() };
  const jobBy = { id: new Map<string, string>(), number: new Map<string, string>() };
  const invoiceBy = { id: new Map<string, string>(), number: new Map<string, string>() };
  const vehicleOwner = new Map<string, string>();
  const people = customerIndex<Person & { key: string }>();
  const lineCount = new Map<string, number>();

  const remember = (map: Map<string, string | null>, k: string | null | undefined, key: string) => {
    if (!k) return;
    if (!map.has(k)) map.set(k, key);
    else if (map.get(k) !== key) map.set(k, null);   // two different people with one name: don't guess
  };

  for (const category of CATEGORIES) for (const table of tables.filter(t => t.category === category)) {
    const column = Object.fromEntries(Object.entries(table.mapping).map(([field, header]) => [field, table.headers.indexOf(header)]));
    table.rows.forEach((cells, i) => {
      const row = i + 2;   // the header is row 1
      const get = (field: string) => column[field] >= 0 ? cells[column[field]] ?? '' : '';
      const id = n.clean(get('externalId'), 100);
      const warnings: WarningCode[] = [];
      const readDate = (field: string) => { const raw = get(field).trim(); const d = n.date(raw); if (raw && !d) warnings.push('bad_date'); return d; };
      const skip = (code: WarningCode) => skipped.push({ category, row, code });
      const customerRef = () => customerBy.id.get(n.clean(get('customerId'), 100) || '')
        || customerBy.email.get(n.email(get('customerEmail')) || '') || customerBy.phone.get(n.phone(get('customerPhone')) || '')
        || customerBy.name.get(n.nameKey(get('customerName'))) || undefined;
      const vehicleRef = () => vehicleBy.id.get(n.clean(get('vehicleId'), 100) || '') || vehicleBy.rego.get(n.rego(get('rego')) || '') || undefined;
      const money = () => ({ total_cents: n.cents(get('total')), total_ex_gst_cents: n.cents(get('totalEx')), gst_cents: n.cents(get('gst')) });
      const add = (key: string, data: Record<string, any>, links: Rec['links'] = {}) => {
        const at = `${category}:${key}`;
        const first = seen.get(at);
        if (first) {   // the same thing twice: keep the first, fill its gaps
          for (const [k, v] of Object.entries(data)) if (first.data[k] == null && v != null) first.data[k] = v;
          if (!first.warnings.includes('merged_in_file')) first.warnings.push('merged_in_file');
          return;
        }
        const rec: Rec = { category, row, key, data, links, warnings };
        seen.set(at, rec); records.push(rec);
      };

      if (category === 'customers') {
        const company = n.clean(get('company'), 200);
        const person = n.clean(get('name'), 200) || n.clean(`${get('firstName')} ${get('lastName')}`, 200);
        if (!person && !company) return skip('missing_required');
        const phones = [n.phone(get('phone')), n.phone(get('phone2'))];
        const data = {
          name: person || company, company, phone: phones[0] || phones[1], phone_other: phones[0] && phones[1] !== phones[0] ? phones[1] : null,
          email: n.email(get('email')),
          address: n.clean([get('address'), get('suburb'), get('city'), get('postcode')].filter(x => x.trim()).join(', '), 400),
          notes: n.clean(get('notes'), 2000), source_created_on: readDate('createdDate'),
          account_type: company ? 'business' : 'individual',
        };
        let key = id || hash([data.email, data.phone, n.nameKey(data.name), n.nameKey(data.address)].join('|'));
        const found = people.find(data);
        if (found.match) key = found.match.key;
        else { if (found.shares) warnings.push('duplicate_customer'); people.add({ ...data, key }); }
        add(key, data);
        if (id) customerBy.id.set(id, key);
        if (data.email) customerBy.email.set(data.email, key);
        if (data.phone) customerBy.phone.set(data.phone, key);
        remember(customerBy.name, n.nameKey(data.name), key);
        if (company) remember(customerBy.name, n.nameKey(company), key);
      } else if (category === 'vehicles') {
        const plate = n.rego(get('rego'));
        const vin = n.clean(get('vin'), 40)?.toUpperCase().replace(/[^A-Z0-9]/g, '') || null;
        if (!plate && !vin) return skip('missing_required');
        if (plate && !n.validNzRego(plate)) warnings.push('bad_rego');
        const customer = customerRef();
        if (!customer) warnings.push('vehicle_no_customer');
        const key = id || vin || plate!;
        add(key, { rego: plate, vin, make: n.clean(get('make'), 80), model: n.clean(get('model'), 80), year: n.whole(get('year'), 2100),
          colour: n.clean(get('colour'), 40), odometer: n.whole(get('odometer'), 5_000_000) }, { customer });
        if (id) vehicleBy.id.set(id, key);
        if (plate) vehicleBy.rego.set(plate, key);
        if (customer) vehicleOwner.set(key, customer);
      } else if (category === 'jobs') {
        const num = n.clean(get('number'), 60);
        if (!num && !id) return skip('missing_required');
        const key = id || num!;
        const vehicle = vehicleRef();
        add(key, { number: num, date_in: readDate('dateIn'), date_out: readDate('dateOut'), status: n.clean(get('status'), 60),
          description: n.clean(get('description'), 4000), mechanic_name: n.clean(get('mechanic'), 120), odometer: n.whole(get('odometer'), 5_000_000),
          rego: n.rego(get('rego')) }, { vehicle, customer: customerRef() || vehicleOwner.get(vehicle || '') });
        if (id) jobBy.id.set(id, key);
        if (num) jobBy.number.set(num, key);
      } else if (category === 'quotes' || category === 'invoices') {
        const num = n.clean(get('number'), 60);
        if (!num && !id) return skip('missing_required');
        const key = id || num!;
        const job = category === 'invoices' ? jobBy.id.get(n.clean(get('jobId'), 100) || '') || jobBy.number.get(n.clean(get('jobNumber'), 60) || '') : undefined;
        if (category === 'invoices' && !job) warnings.push('invoice_no_job');
        const jobRec = job ? seen.get(`jobs:${job}`) : null;
        const vehicle = vehicleRef() || jobRec?.links.vehicle;
        add(key, { number: num, issued_on: readDate('date'), description: n.clean(get('description'), 4000),
          ...(category === 'quotes' ? { status: n.clean(get('status'), 60) } : { paid_status: n.clean(get('paidStatus'), 60) }),
          rego: n.rego(get('rego')) || jobRec?.data.rego || null, ...money() },
          { vehicle, customer: customerRef() || jobRec?.links.customer || vehicleOwner.get(vehicle || ''), ...(job ? { job } : {}) });
        if (category === 'invoices') { if (id) invoiceBy.id.set(id, key); if (num) invoiceBy.number.set(num, key); }
      } else if (category === 'invoice_items') {
        const invoice = invoiceBy.id.get(n.clean(get('invoiceId'), 100) || '') || invoiceBy.number.get(n.clean(get('invoiceNumber'), 60) || '');
        const description = n.clean(get('description'), 1000);
        if (!description) return skip('missing_required');
        if (!invoice) return skip('items_no_invoice');
        const line = (lineCount.get(invoice) || 0) + 1;
        lineCount.set(invoice, line);
        add(`${invoice}#${line}`, { description, qty: n.number(get('qty')), unit_price_cents: n.cents(get('unitPrice')), total_cents: n.cents(get('total')) }, { invoice });
      } else if (category === 'inventory') {
        const name = n.clean(get('name'), 200), sku = n.clean(get('sku'), 80);
        if (!name && !sku) return skip('missing_required');
        add(id || sku || hash(n.nameKey(name)), { name: name || sku, sku, unit_price: n.number(get('cost')), sell_price_incl_gst: n.number(get('sell')),
          quantity: n.whole(get('qty'), 1_000_000), supplier: n.clean(get('supplier'), 160), min_stock_level: n.whole(get('minStock'), 1_000_000) });
      } else {
        const name = n.clean(get('name'), 160);
        if (!name) return skip('missing_required');
        const hours = n.number(get('hours'));
        add(id || hash(n.nameKey(name)), { name, description: n.clean(get('description'), 1000), price_cents: n.cents(get('price')),
          duration_minutes: n.whole(get('duration'), 100_000) ?? (hours === null ? null : Math.round(hours * 60)) });
      }
    });
  }
  return { records, skipped };
}
