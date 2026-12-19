// The date range, and what the workshop is told before anything is imported.
import { CATEGORIES, WARNING_LABEL, type Category, type Rec, type Table, type WarningCode } from './types.js';
import { buildRecords } from './link.js';

export interface Plan {
  records: Rec[];
  counts: Record<Category, number>;
  outsideRange: number;
  warnings: { code: WarningCode; label: string; count: number }[];
  problems: { category: Category; row: number; code: WarningCode; label: string }[];
}

const DATED: Partial<Record<Category, string>> = { jobs: 'date_in', invoices: 'issued_on', quotes: 'issued_on' };

/** Customers and vehicles always come across in full; the range only limits jobs, invoices and quotes. */
export function planImport(tables: Table[], range: { start: string | null; end: string | null }): Plan {
  const built = buildRecords(tables);
  const dropped = new Set<string>();
  let outsideRange = 0;
  for (const r of built.records) {
    const d = DATED[r.category] && r.data[DATED[r.category]!];
    if (d && ((range.start && d < range.start) || (range.end && d > range.end))) { dropped.add(`${r.category}:${r.key}`); outsideRange++; }
  }
  const records = built.records.filter(r => !dropped.has(`${r.category}:${r.key}`)
    && !(r.category === 'invoice_items' && dropped.has(`invoices:${r.links.invoice}`)));
  for (const r of records) if (r.links.job && dropped.has(`jobs:${r.links.job}`)) delete r.links.job;

  const problems = [
    ...built.skipped,
    ...records.flatMap(r => r.warnings.map(code => ({ category: r.category, row: r.row, code }))),
  ].map(p => ({ ...p, label: WARNING_LABEL[p.code] }));
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, records.filter(r => r.category === c).length])) as Record<Category, number>;
  const warnings = (Object.keys(WARNING_LABEL) as WarningCode[])
    .map(code => ({ code, label: WARNING_LABEL[code], count: problems.filter(p => p.code === code).length })).filter(w => w.count);
  return { records, counts, outsideRange, warnings, problems };
}
