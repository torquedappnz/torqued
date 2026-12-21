// Mechanical breakdown insurance (MBI), resold by Torqued for an underwriter.
// Pure rules shared by the server and the screens: which tier a car falls into, what a policy
// costs, who pays what on a claim, and whether the service history backs the claim up.
//
// The rate card below is a PLACEHOLDER so the whole flow can be built and tested. Every figure
// is replaced by the underwriter's terms (admin → Insurance → Rate card) before anything is sold.

export type Tier = 1 | 2;
export type Excess = 250 | 500;
export type Term = 1 | 2 | 3;
export type PayPlan = 'lump' | 'afterpay' | 'klarna' | 'monthly';

export const EXCESSES: Excess[] = [250, 500];
export const TERMS: Term[] = [1, 2, 3];
export const PAY_PLANS: PayPlan[] = ['lump', 'afterpay', 'klarna', 'monthly'];

export interface Rates {
  perYear: Record<Tier, number>;          // premium for one year, $250 excess, no loadings, GST included
  excessDiscount: Record<Excess, number>; // 0.12 = 12% off
  termDiscount: Record<Term, number>;     // off the yearly price when buying 2 or 3 years at once
  hybridLoading: number;                  // added on top for hybrids
  monthlyLoading: number;                 // paying monthly costs more than a lump sum
  claimLimit: Record<Tier, number>;       // most the policy pays on one claim
  termLimit: number;                      // most it pays over the whole term (0 = not set yet)
  maxAge: Record<Tier, number>;           // oldest car (years) we will cover when the policy starts
  maxOdometer: Record<Tier, number>;      // highest km when the policy starts
  waitingDays: number;                    // days after the start date before a claim can be made...
  waitingKm: number;                      // ...and km driven, whichever is later
  serviceMonths: number;                  // the car must be serviced at least this often...
  serviceKm: number;                      // ...or this many km, whichever comes first
  serviceGraceMonths: number;             // allowed past the due date
  serviceGraceKm: number;
}

export const DEFAULT_RATES: Rates = {
  perYear: { 1: 590, 2: 890 },
  excessDiscount: { 250: 0, 500: 0.12 },
  termDiscount: { 1: 0, 2: 0.04, 3: 0.07 },
  hybridLoading: 0.1,
  monthlyLoading: 0.08,
  claimLimit: { 1: 5000, 2: 7500 },
  termLimit: 0,
  maxAge: { 1: 12, 2: 10 },
  maxOdometer: { 1: 160000, 2: 130000 },
  waitingDays: 30,
  waitingKm: 1000,
  serviceMonths: 12,
  serviceKm: 15000,
  serviceGraceMonths: 1,
  serviceGraceKm: 1000,
};

/** Stored rates can be partial or old: anything missing falls back to the default. */
export function mergeRates(stored: any): Rates {
  const r: any = { ...DEFAULT_RATES };
  if (!stored || typeof stored !== 'object') return r;
  const num = (v: any, fallback: number) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : fallback);
  for (const k of ['hybridLoading', 'monthlyLoading', 'termLimit', 'waitingDays', 'waitingKm', 'serviceMonths', 'serviceKm', 'serviceGraceMonths', 'serviceGraceKm'] as const) r[k] = num(stored[k], DEFAULT_RATES[k]);
  // These are one figure per plan. An older rate card held a single figure for both.
  for (const k of ['claimLimit', 'maxAge', 'maxOdometer'] as const) {
    const v = stored[k];
    r[k] = typeof v === 'object' && v ? { 1: num(v[1], DEFAULT_RATES[k][1]), 2: num(v[2], DEFAULT_RATES[k][2]) } : v !== undefined && Number.isFinite(Number(v)) ? { 1: Number(v), 2: Number(v) } : { ...DEFAULT_RATES[k] };
  }
  r.perYear = { 1: num(stored.perYear?.[1], DEFAULT_RATES.perYear[1]), 2: num(stored.perYear?.[2], DEFAULT_RATES.perYear[2]) };
  r.excessDiscount = { 250: num(stored.excessDiscount?.[250], 0), 500: num(stored.excessDiscount?.[500], DEFAULT_RATES.excessDiscount[500]) };
  r.termDiscount = { 1: 0, 2: num(stored.termDiscount?.[2], DEFAULT_RATES.termDiscount[2]), 3: num(stored.termDiscount?.[3], DEFAULT_RATES.termDiscount[3]) };
  return r;
}

// ── What kind of car is it? ─────────────────────────────────────────────────

export interface CarFacts {
  make?: string | null;
  model?: string | null;
  variant?: string | null;
  year?: number | null;
  fuel?: string | null;
  engineCc?: number | null;
  odometer?: number | null;
  use?: 'private' | 'commercial' | null;   // what the owner says it is used for
}

const EUROPEAN = new Set([
  'audi', 'bmw', 'mercedes-benz', 'mercedes', 'volkswagen', 'vw', 'skoda', 'seat', 'cupra', 'volvo', 'porsche', 'mini',
  'land rover', 'range rover', 'jaguar', 'peugeot', 'citroen', 'ds', 'renault', 'fiat', 'abarth', 'alfa romeo', 'opel',
  'vauxhall', 'saab', 'smart', 'lotus', 'maserati', 'ferrari', 'lamborghini', 'bentley', 'rolls-royce', 'aston martin',
  'mclaren', 'dacia', 'polestar', 'lancia',
]);
const clean = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export const isEuropean = (make: unknown) => EUROPEAN.has(clean(make));

// Words in a model or registry variant that mean a turbo or supercharger.
const TURBO_WORDS = /\b(turbo|biturbo|twin[- ]?turbo|tsi|tfsi|tdi|gti|gtd|gte|ecoboost|boosterjet|t-?gdi|tce|bluetec|cdi|crdi|d-?4d|dci|hdi|jtd|multijet|skyactiv-?d|supercharged|kompressor|wrx|sti|levorg|cupra|mps|xt|gt-four|\d\.\dt|\d{2,3}t|t[1-9]|d[1-9])\b/i;
const HYBRID_WORDS = /\b(hybrid|hev|phev|plug-?in|prius|aqua|e-?power|ioniq hybrid|eco-?hybrid|mild hybrid|mhev)\b/i;
const EV_WORDS = /\b(electric|bev|ev|leaf|model [3sxy]|e-tron|id\.[3-9]|kona electric|mx-30 ev)\b/i;
const COMMERCIAL_WORDS = /\b(taxi|cab|courier|rideshare|uber|hire|rental|ambulance|hearse|tipper|flatdeck|cab chassis)\b/i;
const ALL_ELECTRIC_MAKES = new Set(['tesla', 'polestar']);

export interface Classification {
  tier: Tier;
  european: boolean;
  turbo: boolean;
  hybrid: boolean;
  electric: boolean;
  eligible: boolean;
  /** Plain reasons the car is not covered, shown to the customer. */
  blockers: string[];
  /** Why it landed in its tier, shown to the customer. */
  reasons: string[];
}

export function classifyCar(car: CarFacts, rates: Rates = DEFAULT_RATES, now: Date = new Date()): Classification {
  const make = clean(car.make);
  const text = `${car.model ?? ''} ${car.variant ?? ''}`.trim();
  const fuel = clean(car.fuel);
  const electric = ALL_ELECTRIC_MAKES.has(make) || (fuel ? /^electric/.test(fuel) : EV_WORDS.test(text) && !HYBRID_WORDS.test(text));
  const hybrid = !electric && (/hybrid/.test(fuel) || HYBRID_WORDS.test(text));
  const diesel = /diesel/.test(fuel);
  const european = isEuropean(make);
  const turbo = !electric && (diesel || TURBO_WORDS.test(text) || (car.engineCc ? car.engineCc <= 1000 && /boost|turbo/i.test(text) : false));

  const tier: Tier = european || turbo ? 2 : 1;
  const blockers: string[] = [];
  if (car.use === 'commercial' || COMMERCIAL_WORDS.test(text)) blockers.push('Cover is for private cars only. Vehicles used commercially (taxi, courier, rideshare, hire) are not covered.');
  if (electric) blockers.push('We can’t cover electric vehicles yet.');
  const year = Number(car.year) || 0;
  if (year && now.getFullYear() - year > rates.maxAge[tier]) blockers.push(`The car must be no more than ${rates.maxAge[tier]} years old when the policy starts.`);
  const km = Number(car.odometer) || 0;
  if (km && km > rates.maxOdometer[tier]) blockers.push(`The car must have done no more than ${rates.maxOdometer[tier].toLocaleString('en-NZ')} km when the policy starts.`);

  const reasons: string[] = [];
  if (european) reasons.push('European make');
  if (turbo) reasons.push(diesel ? 'Turbo diesel' : 'Turbocharged engine');
  if (hybrid) reasons.push('Hybrid system');
  if (!reasons.length) reasons.push('Everyday petrol car');
  return { tier, european, turbo, hybrid, electric, eligible: blockers.length === 0, blockers, reasons };
}

// ── What does it cost? ──────────────────────────────────────────────────────

const money = (n: number) => Math.round(n * 100) / 100;

export interface PremiumOption {
  excess: Excess;
  term: Term;
  total: number;            // whole term, GST included
  perYear: number;
  perMonth: number;         // when paid monthly (includes the monthly loading)
  monthlyTotal: number;
  fortnightly: number;      // Afterpay / Klarna: four equal fortnightly payments
  lines: { label: string; amount: number }[];
}

export function premiumFor(c: Pick<Classification, 'tier' | 'hybrid'>, excess: Excess, term: Term, rates: Rates = DEFAULT_RATES): PremiumOption {
  const base = rates.perYear[c.tier];
  const hybrid = c.hybrid ? base * rates.hybridLoading : 0;
  const before = base + hybrid;
  const excessOff = before * (rates.excessDiscount[excess] || 0);
  const afterExcess = before - excessOff;
  const termOff = afterExcess * (rates.termDiscount[term] || 0);
  const perYear = money(afterExcess - termOff);
  const total = money(perYear * term);
  const monthlyTotal = money(total * (1 + rates.monthlyLoading));
  return {
    excess, term, total, perYear,
    perMonth: money(monthlyTotal / (term * 12)), monthlyTotal,
    fortnightly: money(total / 4),
    lines: [
      { label: `Tier ${c.tier} yearly cover`, amount: money(base) },
      ...(hybrid ? [{ label: 'Hybrid loading', amount: money(hybrid) }] : []),
      ...(excessOff ? [{ label: `$${excess} excess discount`, amount: -money(excessOff) }] : []),
      ...(termOff ? [{ label: `${term}-year discount`, amount: -money(termOff) }] : []),
    ],
  };
}

export function allOptions(c: Pick<Classification, 'tier' | 'hybrid'>, rates: Rates = DEFAULT_RATES): PremiumOption[] {
  return EXCESSES.flatMap(e => TERMS.map(t => premiumFor(c, e, t, rates)));
}

/** What the customer pays now, and what is still to come, for each way of paying. */
export function paymentSchedule(o: PremiumOption, plan: PayPlan) {
  if (plan === 'monthly') return { today: o.perMonth, count: o.term * 12, every: 'month', total: o.monthlyTotal };
  if (plan === 'afterpay' || plan === 'klarna') return { today: o.fortnightly, count: 4, every: 'fortnight', total: o.total };
  return { today: o.total, count: 1, every: 'once', total: o.total };
}

// ── Who pays what on a claim? ───────────────────────────────────────────────

export interface ClaimSplit {
  repairTotal: number;
  insurerPays: number;
  customerPays: number;     // the excess, plus anything over the claim limit
  excess: number;
  overLimit: number;
}

/** A $2,000 repair with a $400 excess: the policy pays $1,600 and the customer pays $400. */
export function claimSplit(repairTotal: number, excess: number, claimLimit: number = Infinity, coveredOverride?: number | null): ClaimSplit {
  const total = Math.max(0, money(Number(repairTotal) || 0));
  const ex = Math.max(0, Number(excess) || 0);
  const wanted = coveredOverride != null && Number.isFinite(Number(coveredOverride)) ? Math.max(0, Number(coveredOverride)) : Math.max(0, total - ex);
  const insurerPays = money(Math.min(wanted, total, claimLimit));
  const customerPays = money(total - insurerPays);
  return { repairTotal: total, insurerPays, customerPays, excess: Math.min(ex, total), overLimit: money(Math.max(0, Math.min(wanted, total) - insurerPays)) };
}

// ── Does the service history back the claim up? ─────────────────────────────

export interface ServiceRecord { date: string | null; mileage?: number | null; work?: string | null; provider?: string | null }
export interface ServiceEvidence {
  records: { date: string; mileage: number | null; work: string; provider: string }[];
  gaps: { from: string; to: string; months: number; km: number | null }[];
  lastService: string | null;
  monthsSinceLast: number | null;
  compliant: boolean;
  summary: string;
}

const monthsBetween = (a: string, b: string) => Math.round(((Date.parse(b) - Date.parse(a)) / 864e5 / 30.4375) * 10) / 10;

/**
 * The underwriter may argue the car was not serviced on time. This lists every service on file and
 * every stretch longer than the maker's interval, from the day the policy started to the day of the claim.
 */
export function serviceEvidence(history: ServiceRecord[], opts: { asOf: string; since: string; months: number; km: number }): ServiceEvidence {
  const records = history
    .filter(h => h.date && !Number.isNaN(Date.parse(h.date)))
    .map(h => ({ date: String(h.date).slice(0, 10), mileage: h.mileage != null && Number(h.mileage) > 0 ? Number(h.mileage) : null, work: String(h.work || 'Service'), provider: String(h.provider || 'Unknown workshop') }))
    .sort((a, b) => a.date.localeCompare(b.date));
  // Gaps count from the last service before the policy began (the car was serviced then, or it was not).
  const before = [...records].reverse().find(r => r.date <= opts.since);
  const inside = records.filter(r => r.date > opts.since && r.date <= opts.asOf);
  const line = [...(before ? [before] : []), ...inside];
  const gaps: ServiceEvidence['gaps'] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const months = monthsBetween(line[i].date, line[i + 1].date);
    const km = line[i].mileage != null && line[i + 1].mileage != null ? line[i + 1].mileage! - line[i].mileage! : null;
    if (months > opts.months || (km != null && km > opts.km)) gaps.push({ from: line[i].date, to: line[i + 1].date, months, km });
  }
  const last = line.length ? line[line.length - 1] : null;
  const monthsSinceLast = last ? monthsBetween(last.date, opts.asOf) : null;
  if (last && monthsSinceLast! > opts.months) gaps.push({ from: last.date, to: opts.asOf, months: monthsSinceLast!, km: null });
  const compliant = !!last && gaps.length === 0;
  const summary = !last ? 'No service history on file for this car.'
    : compliant ? `Serviced on schedule: ${line.length} service${line.length === 1 ? '' : 's'} on file, the last on ${last.date}.`
    : `${gaps.length} service gap${gaps.length === 1 ? '' : 's'} longer than ${opts.months} months or ${opts.km.toLocaleString('en-NZ')} km.`;
  return { records, gaps, lastService: last?.date ?? null, monthsSinceLast, compliant, summary };
}

// ── Cover terms ─────────────────────────────────────────────────────────────

export const COVER_CONDITIONS = [
  'For privately used cars only. Not for commercial-use vehicles (taxi, courier, rideshare, hire).',
  'The car must be serviced in line with the manufacturer’s service guidelines and the owner’s manual, and the servicing must be on record.',
  'Cover starts after the waiting period. Claims can only be made once the policy is active.',
];
export const COVER_EXCLUSIONS = [
  'Tyres.',
  'Normal wear and tear items such as brake pads, wiper blades, filters, clutches and batteries.',
  'Failures caused by neglect, for example a cambelt that was not replaced on schedule.',
  'Servicing, adjustments and other routine maintenance.',
  'Accident, theft, fire, flood or other damage that is not a mechanical or electrical breakdown.',
];

export const POLICY_STATUSES = ['pending_underwriter', 'awaiting_payment', 'active', 'expired', 'cancelled'] as const;
export type PolicyStatus = typeof POLICY_STATUSES[number];
export const CLAIM_STATUSES = ['lodged', 'inspection_booked', 'inspected', 'quoted', 'approved', 'declined', 'repair_booked', 'completed', 'insurer_invoiced', 'insurer_paid', 'mechanic_paid', 'closed'] as const;
export type ClaimStatus = typeof CLAIM_STATUSES[number];

export const POLICY_LABEL: Record<PolicyStatus, string> = {
  pending_underwriter: 'Waiting for our insurer', awaiting_payment: 'Awaiting payment', active: 'Active', expired: 'Expired', cancelled: 'Cancelled',
};
export const CLAIM_LABEL: Record<ClaimStatus, string> = {
  lodged: 'Claim lodged', inspection_booked: 'Inspection booked', inspected: 'Inspected', quoted: 'Quote ready',
  approved: 'Approved', declined: 'Declined', repair_booked: 'Repair booked', completed: 'Repair done',
  insurer_invoiced: 'Insurer invoiced', insurer_paid: 'Insurer paid', mechanic_paid: 'Workshop paid', closed: 'Closed',
};

export const PLAN_NAME: Record<Tier, string> = { 1: 'Everyday', 2: 'European & Turbo' };
export const policyNumber = (n: number) => `MBI-${String(n).padStart(5, '0')}`;
export const claimNumber = (n: number) => `MBC-${String(n).padStart(5, '0')}`;

/** End date of a policy that starts on `start` (a YYYY-MM-DD day) and runs `term` years. */
export function endDate(start: string, term: Term): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + term);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
export function claimableFrom(start: string, waitingDays: number): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + waitingDays);
  return d.toISOString().slice(0, 10);
}
