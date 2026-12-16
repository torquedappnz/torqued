// Weekly workshop payouts: what is owed, and the bank file. No database or network here, so the
// money maths can be checked on its own. All amounts are whole cents.

export interface Receipt { stripe_session_id: string; booking_id: string; gross_cents: number; refunded_cents: number; fee_cents: number | null; dispute_status: string | null; paid_at: string }
export interface BookingRow { id: string; transaction_id?: string | null; mechanic_id: string | null; status: string; completed_at: string | null; vehicle_rego?: string | null }
export interface PayoutLine { mechanic_id: string; stripe_session_id: string; booking_id: string; rego: string | null; cancelled: boolean; gross_cents: number; refunded_cents: number; fee_cents: number; amount_cents: number; already_paid_cents: number }
export interface WorkshopOwed { mechanic_id: string; jobs: number; gross_cents: number; refunded_cents: number; fee_cents: number; adjustment_cents: number; net_cents: number; lines: PayoutLine[] }
export interface Held { booking_id: string; mechanic_id: string | null; rego: string | null; amount_cents: number; reason: string }

const DAY = 864e5;
const nzParts = (at: Date) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(at);
  const g = (t: string) => Number(p.find(x => x.type === t)!.value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
};
export const nzToday = (at = new Date()) => new Date(nzParts(at)).toISOString().slice(0, 10);

/** The most recent Sunday that has finished in New Zealand. */
export function lastWeekEnding(at = new Date()): string {
  const today = new Date(`${nzToday(at)}T00:00:00Z`);
  return new Date(today.getTime() - (today.getUTCDay() || 7) * DAY).toISOString().slice(0, 10);
}
export const isFinishedWeek = (iso: unknown): iso is string =>
  typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T00:00:00Z`).getUTCDay() === 0 && iso <= lastWeekEnding();

/** The instant a Sunday ends in New Zealand, daylight saving included. */
export function weekEndInstant(sunday: string): number {
  const midnight = new Date(`${sunday}T00:00:00Z`).getTime() + DAY;     // Monday 00:00 on an NZ clock
  const guess = midnight - (nzParts(new Date(midnight)) - midnight);
  return midnight - (nzParts(new Date(guess)) - guess);
}
/** DDMMYY, as banks write it. */
export const ddmmyy = (iso: string) => iso.slice(8, 10) + iso.slice(5, 7) + iso.slice(2, 4);

/**
 * What each workshop is owed up to the end of a week. Only money Torqued actually collected counts:
 * cash or card taken by the workshop itself never reaches here. A refund made after a payout comes
 * back as a negative line, which nets off the next one.
 */
export function workOutOwed(receipts: Receipt[], bookings: BookingRow[], paidBySession: Map<string, number>, weekEnding: string): { workshops: WorkshopOwed[]; held: Held[] } {
  const cutoff = weekEndInstant(weekEnding);
  const byKey = new Map<string, BookingRow[]>();
  for (const b of bookings) for (const k of new Set([b.id, b.transaction_id].filter(Boolean) as string[])) byKey.set(k, [...(byKey.get(k) ?? []), b]);
  const shops = new Map<string, WorkshopOwed & { seen: Set<string> }>();
  const held: Held[] = [];
  for (const r of receipts) {
    const rows = byKey.get(r.booking_id) ?? [];      // a diagnostic + repair booking is two rows, one payment
    const main = rows.find(b => b.id === r.booking_id) ?? rows[0];
    const kept = Math.max(0, r.gross_cents - r.refunded_cents);
    const fee = Math.min(kept, r.fee_cents ?? 0);    // fully refunded: Torqued wears Stripe's fee, the workshop isn't charged for it
    const already = paidBySession.get(r.stripe_session_id) ?? 0;
    const amount = kept - fee - already;
    const hold = (reason: string) => held.push({ booking_id: r.booking_id, mechanic_id: main?.mechanic_id ?? null, rego: main?.vehicle_rego ?? null, amount_cents: amount, reason });
    if (amount === 0) continue;
    if (!main?.mechanic_id) { hold('No matching booking'); continue; }
    if (r.dispute_status && !['won', 'warning_closed'].includes(r.dispute_status)) { hold(r.dispute_status === 'lost' ? 'Customer won a card dispute' : 'Customer is disputing the payment'); continue; }
    if (r.fee_cents == null) { hold('Stripe has not settled this payment yet'); continue; }
    if (!already) {
      const open = rows.filter(b => !['completed', 'cancelled'].includes(b.status));
      if (open.length) { hold('Job not marked completed'); continue; }
      const done = Math.max(...rows.map(b => new Date((b.status === 'completed' && b.completed_at) || r.paid_at).getTime()));
      if (done >= cutoff) continue;                   // next week's payout
    }
    const w = shops.get(main.mechanic_id) ?? { mechanic_id: main.mechanic_id, jobs: 0, gross_cents: 0, refunded_cents: 0, fee_cents: 0, adjustment_cents: 0, net_cents: 0, lines: [], seen: new Set<string>() };
    if (already) w.adjustment_cents += amount;
    else {
      w.gross_cents += r.gross_cents; w.refunded_cents += r.refunded_cents; w.fee_cents += fee;
      if (!w.seen.has(r.booking_id)) { w.seen.add(r.booking_id); w.jobs += 1; }
    }
    w.net_cents += amount;
    w.lines.push({ mechanic_id: main.mechanic_id, stripe_session_id: r.stripe_session_id, booking_id: r.booking_id, rego: main.vehicle_rego ?? null, cancelled: main.status === 'cancelled',
      gross_cents: r.gross_cents, refunded_cents: r.refunded_cents, fee_cents: fee, amount_cents: amount, already_paid_cents: already });
    shops.set(main.mechanic_id, w);
  }
  return { workshops: [...shops.values()].map(({ seen, ...w }) => w), held };
}

export interface FilePayment { bank_account_name: string; bank_account_number: string; account_no: string; net_cents: number }

/**
 * Westpac NZ payment file (Deskbank / Corporate Online CSV): one "A" record for the paying account,
 * then a "D" record per payment. Particulars "Torqued", Code DDMMYY of the week ending, Reference
 * the workshop's Torqued account number.
 */
export function deskbankFile(payer: { name: string; account: string }, payments: FilePayment[], weekEnding: string, payDate: string): string {
  // Banks accept plain capitals, digits and a few marks; a comma in a name would break the columns.
  const text = (s: string, max: number) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 &.\/-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
  const [pBank, pBranch, pBase, pSuffix] = payer.account.split('-');
  const rows = [['A', 1, pBank, pBranch, text(payer.name, 30), '', text(`Torqued ${ddmmyy(weekEnding)}`, 20), ddmmyy(payDate), '']];
  payments.forEach((p, i) => {
    if (!Number.isSafeInteger(p.net_cents) || p.net_cents <= 0) throw new Error(`Bad amount for ${p.account_no}`);
    const [bank, branch, base, suffix] = p.bank_account_number.split('-');
    rows.push(['D', i + 2, bank, branch, base, suffix, 50, 'DC', p.net_cents, text(p.bank_account_name, 20), 'Torqued', ddmmyy(weekEnding), text(p.account_no, 12),
      pBank, pBranch, pBase, pSuffix, text(payer.name, 20), '']);
  });
  return rows.map(r => r.join(',')).join('\r\n') + '\r\n';
}
