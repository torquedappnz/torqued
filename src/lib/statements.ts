// Account statements: what a business account owed, was charged and paid over one month.
// Money is added up in cents. Dates are NZ calendar dates, 'YYYY-MM-DD'.

export interface Charge {
  ref: string;            // invoice number
  rego: string | null;
  chargedOn: string;      // invoiced or completed
  due: string | null;     // null = paid through a claims process
  amount: number;         // dollars this account is billed for the job
  payments: { date: string; amount: number; method: string }[];   // the account's payments on it
}
export interface StatementLine { date: string; ref: string; description: string; charge: number; payment: number; balance: number; }
export interface Statement {
  period: string; start: string; end: string; issued: string; payBy: string | null; payByNote: string;
  opening: number; charged: number; paid: number; closing: number; overdue: number;
  lines: StatementLine[];
  outstanding: { ref: string; rego: string | null; chargedOn: string; due: string | null; remaining: number }[];
}
export interface Terms { payment_terms?: string | null; due_date?: string | null; }
/** Money held on the account that isn't against a particular job. */
export interface Credit { date: string; amount: number; method: string; }

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const monthOf = (date: string) => date.slice(0, 7);
export function addMonths(period: string, n: number): string {
  const [y, m] = period.split('-').map(Number);
  const i = y * 12 + (m - 1) + n;
  return `${Math.floor(i / 12)}-${pad((i % 12) + 1)}`;
}
const lastDay = (period: string) => { const [y, m] = period.split('-').map(Number); return ymd(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()); };
/** The 20th of the month after the given date's month. */
export const twentiethAfter = (date: string) => `${addMonths(monthOf(date), 1)}-20`;

/** When payment is due: the 20th of the following month, unless a set date or a claim was agreed. */
export function dueFor(terms: Terms, chargedOn: string): string | null {
  if (terms.payment_terms === 'claim') return null;
  if (terms.payment_terms === 'custom_date' && terms.due_date) return String(terms.due_date).slice(0, 10);
  return twentiethAfter(chargedOn);
}

export function buildStatement(charges: Charge[], terms: Terms, period: string, today: string, credits: Credit[] = []): Statement {
  const start = `${period}-01`;
  const running = period >= monthOf(today);                 // this month, still going
  const end = running ? today : lastDay(period);
  const issued = running ? today : `${addMonths(period, 1)}-01`;
  const cents = (n: number) => Math.round(n * 100);

  const entries: { date: string; ref: string; description: string; charge: number; payment: number }[] = [];
  const outstanding: Statement['outstanding'] = [];
  let opening = 0, overdue = 0;
  let unused = 0;                                           // credit not yet set against an invoice
  for (const c of credits) {
    if (c.date > end) continue;
    const amount = cents(c.amount);
    unused += amount;
    if (c.date < start) opening -= amount;
    else entries.push({ date: c.date, ref: 'CREDIT', description: `Credit received (${c.method.replace(/_/g, ' ')})`, charge: 0, payment: amount });
  }
  for (const c of [...charges].sort((a, b) => a.chargedOn.localeCompare(b.chargedOn))) {   // credit goes to the oldest first
    if (c.chargedOn > end) continue;                        // not billed yet (deposits wait for the job)
    const amount = cents(c.amount);
    const payments = c.payments.filter(p => p.date <= end);
    const paidAll = payments.reduce((t, p) => t + cents(p.amount), 0);
    if (c.chargedOn < start) opening += amount - payments.filter(p => p.date < start).reduce((t, p) => t + cents(p.amount), 0);
    else entries.push({ date: c.chargedOn, ref: c.ref, description: `Invoice${c.rego ? ` · ${c.rego}` : ''}`, charge: amount, payment: 0 });
    // Payments this month, plus any deposit paid earlier on a job billed this month.
    for (const p of payments) {
      if (p.date >= start || c.chargedOn >= start) entries.push({ date: p.date, ref: c.ref, description: `Payment received (${p.method.replace(/_/g, ' ')})`, charge: 0, payment: cents(p.amount) });
    }
    const fromCredit = Math.min(unused, Math.max(0, amount - paidAll));
    unused -= fromCredit;
    const remaining = amount - paidAll - fromCredit;
    if (remaining > 0) {
      outstanding.push({ ref: c.ref, rego: c.rego, chargedOn: c.chargedOn, due: c.due, remaining: remaining / 100 });
      if (c.due && c.due < issued) overdue += remaining;
    }
  }
  entries.sort((a, b) => a.date.localeCompare(b.date) || b.charge - a.charge || a.ref.localeCompare(b.ref));
  let balance = opening;
  const lines = entries.map(e => {
    balance += e.charge - e.payment;
    return { date: e.date, ref: e.ref, description: e.description, charge: e.charge / 100, payment: e.payment / 100, balance: balance / 100 };
  });
  outstanding.sort((a, b) => a.chargedOn.localeCompare(b.chargedOn));

  const claim = terms.payment_terms === 'claim';
  const agreed = terms.payment_terms === 'custom_date' && terms.due_date ? String(terms.due_date).slice(0, 10) : null;
  const payBy = balance <= 0 || claim ? null : agreed ?? `${addMonths(period, 1)}-20`;
  return {
    period, start, end, issued, payBy,
    payByNote: balance <= 0 ? 'Nothing to pay' : claim ? 'Paid through your claims process' : agreed ? 'As agreed for this account' : '20th of the month following',
    opening: opening / 100,
    charged: entries.reduce((t, e) => t + e.charge, 0) / 100,
    paid: entries.reduce((t, e) => t + e.payment, 0) / 100,
    closing: balance / 100, overdue: overdue / 100, lines, outstanding,
  };
}
/** Worth emailing: something is owed (or in credit), or something happened this month. */
export const worthSending = (s: Statement) => s.closing !== 0 || s.lines.length > 0;
