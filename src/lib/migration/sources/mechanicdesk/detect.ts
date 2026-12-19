import { CATEGORIES, type Category, type Mapping } from '../../types.js';
import { FIELDS, REQUIRED } from './defaultMaps.js';

export const headerKey = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Identifies a file layout, so a mapping one workshop confirmed applies to the next. */
export const headerSignature = (headers: string[]) => headers.map(headerKey).sort().join('|').slice(0, 2000);

export function autoMap(headers: string[], category: Category): Mapping {
  const used = new Set<string>();
  const mapping: Mapping = {};
  for (const spec of FIELDS[category]) {
    for (const want of spec.headers) {
      const found = headers.find(h => !used.has(h) && headerKey(h) === want);
      if (found) { mapping[spec.field] = found; used.add(found); break; }
    }
  }
  return mapping;
}

export const missingRequired = (category: Category, mapping: Mapping): string[][] =>
  REQUIRED[category].filter(group => !group.some(field => mapping[field]));

// Order matters: "job types" before "jobs", "invoice items" before "invoices".
const BY_NAME: [RegExp, Category | 'ignore'][] = [
  [/e-?mails?\b|sms|timesheet|\bbills?\b|purchase|supplier/, 'ignore'],
  [/job[\s_-]*types?/, 'job_types'],
  [/invoice.*(item|line)/, 'invoice_items'],
  [/invoice/, 'invoices'], [/quote/, 'quotes'], [/customer/, 'customers'], [/vehicle/, 'vehicles'],
  [/inventory|stock|parts?\b|product/, 'inventory'], [/job/, 'jobs'],
];

export function detectCategory(fileName: string, headers: string[]): Category | 'ignore' {
  const name = fileName.toLowerCase().replace(/\.(csv|xlsx|xls)\b/g, '');
  const sheet = name.split('›').pop()!;
  for (const [re, category] of BY_NAME) if (re.test(sheet)) return category;
  for (const [re, category] of BY_NAME) if (re.test(name)) return category;
  // The name says nothing: go by which layout explains the most columns.
  const scored = CATEGORIES.map(c => ({ c, map: autoMap(headers, c) }))
    .filter(x => !missingRequired(x.c, x.map).length)
    .sort((a, b) => Object.keys(b.map).length - Object.keys(a.map).length);
  return scored[0] && Object.keys(scored[0].map).length >= 3 ? scored[0].c : 'ignore';
}
