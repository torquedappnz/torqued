// Is a scheduled service due? Worked out from the service record, never guessed:
// without a record of it being done we say so, and make no claim about it being due.

export interface HistoryEntry { service_date?: string | null; work_done?: string | null; mileage?: number | string | null; provider?: string | null }
export interface ScheduledItem { title: string; record: number | null; intervalKm: number | null; intervalMonths: number | null }
export interface ServiceInsight { title: string; detail: string; severity: 'good' | 'due' | 'overdue' | 'info'; noRecord: boolean }

/** ISO or NZ-style (22/09/2026) dates → ms, or null. */
export function serviceDateMs(d?: string | null): number | null {
  const s = String(d || '').trim();
  const nz = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  const ms = nz ? Date.UTC(+nz[3], +nz[2] - 1, +nz[1]) : /^\d{4}-\d{2}-\d{2}/.test(s) ? Date.parse(s.slice(0, 10)) : NaN;
  return Number.isFinite(ms) ? ms : null;
}

export const isInspection = (work?: string | null) => /^\s*pre-?purchase inspection/i.test(String(work || ''));

// The record has to be about the same job: [service name, words the work must mention].
const MATCH: [RegExp, RegExp][] = [
  [/brake fluid/i, /brake.{0,20}fluid|fluid.{0,12}brake/i],
  [/coolant|antifreeze/i, /coolant|antifreeze|radiator flush/i],
  [/spark/i, /spark|plugs/i],
  [/haldex/i, /haldex|awd/i],
  [/diff/i, /diff/i],
  [/dsg|trans|gearbox|cvt|atf/i, /dsg|trans|gearbox|cvt|atf|dct/i],
  [/timing|cambelt/i, /timing|cam ?belt/i],
  [/cabin|pollen/i, /cabin|pollen/i],
  [/fuel filter/i, /fuel filter/i],
  [/air filter/i, /(?<!cabin )air filter|engine air/i],
  [/oil/i, /\boil\b|\bservic(e|ed|ing)\b|lube/i],
];

function every(i: ScheduledItem): string {
  const km = i.intervalKm ? `${i.intervalKm.toLocaleString('en-NZ')} km` : '';
  const m = i.intervalMonths;
  const t = m ? (m % 12 === 0 ? (m === 12 ? '12 months' : `${m / 12} years`) : `${m} months`) : '';
  return [km, t].filter(Boolean).join(' or ');
}

export function serviceInsight(item: ScheduledItem, history: HistoryEntry[], currentKm: number, now = Date.now()): ServiceInsight {
  const interval = every(item);
  const rec = item.record != null ? history[item.record - 1] : undefined;
  const rule = MATCH.find(([name]) => name.test(item.title));
  const proven = !!rec && !isInspection(rec.work_done) && (!rule || rule[1].test(String(rec.work_done || '')));
  if (!proven) return { title: item.title, severity: 'info', noRecord: true, detail: interval ? `No record on file; usually every ${interval}.` : 'No record on file.' };

  const doneMs = serviceDateMs(rec!.service_date);
  const doneKm = Number(rec!.mileage) > 0 ? Number(rec!.mileage) : null;
  const kmSince = doneKm != null && currentKm >= doneKm ? currentKm - doneKm : null;
  const monthsSince = doneMs != null && doneMs <= now ? (now - doneMs) / (30.44 * 864e5) : null;
  const when = [doneMs != null ? new Date(doneMs).toLocaleDateString('en-NZ', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }) : '', doneKm != null ? `at ${doneKm.toLocaleString('en-NZ')} km` : ''].filter(Boolean).join(' ');
  // How far through the interval, by whichever limit is closer.
  const used = [item.intervalKm && kmSince != null ? kmSince / item.intervalKm : null, item.intervalMonths && monthsSince != null ? monthsSince / item.intervalMonths : null].filter((n): n is number => n != null);
  if (!used.length) return { title: item.title, severity: 'info', noRecord: false, detail: `${when ? `Last done ${when}` : 'On file without a date or mileage'}, so we can't tell when it's next due.` };
  const share = Math.max(...used);
  return { title: item.title, noRecord: false, severity: share >= 1 ? 'overdue' : share >= 0.85 ? 'due' : 'good', detail: `Last done ${when}; due every ${interval}.` };
}
