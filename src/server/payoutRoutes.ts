// Workshop bank details and weekly payouts. Bank details live in tables only the server can read
// (migration 080). Workshops reach their own with their sign-in; the rest needs a signed-in admin,
// never the shared admin password, so every change has a name against it.
import type express from 'express';
import type Stripe from 'stripe';
import { parseNzAccount, maskAccount } from '../lib/nzBank.js';
import { deskbankFile, isFinishedWeek, lastWeekEnding, nzToday, workOutOwed, type BookingRow, type Receipt } from '../lib/payouts.js';

interface Deps {
  getSupabaseAdmin: () => any;
  getStripe: () => Stripe | null;
  readAdminSession: (token: string) => any | null;
  sendEmail: (to: string, subject: string, title: string, paragraphs: string[]) => Promise<void>;
}

const DAY = 864e5;
const SETTLED_DISPUTES = ['won', 'lost', 'warning_closed'];
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const money = (cents: number) => `${cents < 0 ? '-' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const nzDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const bearer = (req: express.Request) => /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1]?.trim() || '';

class Refused extends Error { constructor(public status: number, message: string) { super(message); } }
const must = <T,>(r: { data: T; error: any }): T => {
  if (!r.error) return r.data;
  if (['42P01', 'PGRST205', 'PGRST202'].includes(r.error.code)) throw new Refused(503, "Payouts aren't switched on yet (database migration 080).");
  throw Object.assign(new Error(r.error.message), { code: r.error.code });
};
// Supabase returns at most 1,000 rows at a time.
async function every(query: () => any): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const page = must<any[]>(await query().range(from, from + 999));
    out.push(...page);
    if (page.length < 1000) return out;
  }
}
const chunks = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

export function payoutRoutes(app: express.Express, { getSupabaseAdmin, getStripe, readAdminSession, sendEmail }: Deps) {
  const db = () => { const s = getSupabaseAdmin(); if (!s) throw new Refused(503, 'Database not configured'); return s; };
  const route = (handler: (req: express.Request, res: express.Response) => Promise<unknown>): express.RequestHandler => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { await handler(req, res); } catch (e) {
      if (e instanceof Refused) return void res.status(e.status).json({ error: e.message });
      console.error('[payouts]', (e as Error).message);
      res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  };
  const audit = async (actor: string, action: string, extra: { mechanic_id?: string; run_id?: string; detail?: any } = {}) =>
    must(await db().from('payout_audit').insert({ actor, action, ...extra }));

  // ── Who is asking ──
  async function workshop(req: express.Request): Promise<{ id: string; email: string }> {
    const token = bearer(req);
    const { data } = token ? await db().auth.getUser(token) : { data: null };
    if (!data?.user) throw new Refused(401, 'Please sign in again to see your payout details.');
    const { data: profile } = await db().from('profiles').select('role').eq('id', data.user.id).maybeSingle();
    if (profile?.role !== 'mechanic') throw new Refused(403, 'This account is not a workshop account.');
    return { id: data.user.id, email: data.user.email || '' };
  }
  async function admin(req: express.Request): Promise<string> {
    const email = readAdminSession(bearer(req))?.email;
    const { data } = email ? await db().from('admin_users').select('email').eq('email', email).maybeSingle() : { data: null };
    if (!data) throw new Refused(401, 'Sign in with your own admin account to see payouts.');
    return email;
  }

  async function accountFor(mechanicId: string) {
    const find = async () => must<any>(await db().from('workshop_payout_accounts').select('*').eq('mechanic_id', mechanicId).maybeSingle());
    const found = await find();
    if (found) return found;
    must(await db().from('workshop_payout_accounts').upsert({ mechanic_id: mechanicId }, { onConflict: 'mechanic_id', ignoreDuplicates: true }));
    return find();
  }

  // ── Workshop portal ──
  const ownView = (a: any) => ({ accountNo: a.account_no, bankName: a.bank_account_name, bankNumber: maskAccount(a.bank_account_number), checked: !!a.bank_verified_at });

  app.get('/api/mechanic/payout-account', route(async (req, res) => {
    const me = await workshop(req);
    const account = await accountFor(me.id);
    const paid = must<any[]>(await db().from('payout_items')
      .select('jobs, gross_cents, refunded_cents, fee_cents, adjustment_cents, net_cents, payout_runs!inner(week_ending, status, closed_at)')
      .eq('mechanic_id', me.id).eq('payout_runs.status', 'paid'));
    res.json({
      ...ownView(account),
      payouts: paid.map(({ payout_runs: run, ...p }) => ({ ...p, weekEnding: run.week_ending, paidAt: run.closed_at }))
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 26),
    });
  }));

  app.post('/api/mechanic/payout-account', route(async (req, res) => {
    const me = await workshop(req);
    const name = String(req.body?.bankName ?? '').replace(/\s+/g, ' ').trim();
    if (name.length < 2 || name.length > 100) throw new Refused(400, 'Enter the legal name on the bank account.');
    const parsed = parseNzAccount(req.body?.bankNumber);
    if ('error' in parsed) throw new Refused(400, parsed.error);
    const before = await accountFor(me.id);
    if (before.bank_account_name === name && before.bank_account_number === parsed.number) return res.json(ownView(before));
    const after = must<any>(await db().from('workshop_payout_accounts').update({
      bank_account_name: name, bank_account_number: parsed.number, bank_updated_at: new Date().toISOString(), bank_verified_at: null, bank_verified_by: null,
    }).eq('mechanic_id', me.id).select('*').single());
    await audit(`workshop:${me.id}`, before.bank_account_number ? 'bank_changed' : 'bank_added', { mechanic_id: me.id, detail: { from: maskAccount(before.bank_account_number), to: maskAccount(parsed.number) } });
    if (me.email) await sendEmail(me.email, 'Your Torqued payout account was updated', 'Payout account updated', [
      `Payouts for Torqued account <b>${esc(after.account_no)}</b> will go to <b>${esc(name)}</b>, ${esc(maskAccount(parsed.number))}. We check new bank details before the first payment.`,
      "<b>Wasn't you?</b> Change your password now and reply to this email so we can stop the next payout.",
    ]).catch(e => console.error('[payouts] bank change email failed:', e?.message));
    res.json(ownView(after));
  }));

  // ── What Stripe collected ──
  async function syncReceipts() {
    const stripe = getStripe();
    if (!stripe) throw new Refused(503, 'Stripe is not configured.');
    const startedAt = new Date();
    const settings = must<any>(await db().from('payout_settings').select('synced_to').single());
    const back = (days: number) => settings.synced_to ? { created: { gte: Math.floor((new Date(settings.synced_to).getTime() - days * DAY) / 1000) } } : {};
    const known = await every(() => db().from('payout_receipts').select('stripe_session_id, payment_intent_id, booking_id, paid_at, fee_cents, dispute_status').order('stripe_session_id'));
    const byIntent = new Map(known.map(r => [r.payment_intent_id, r]));
    const refresh = new Map<string, { stripe_session_id: string; booking_id: string; paid_at: string }>();
    // A checkout can be paid up to a day after it was opened, so look back past the last sync.
    for await (const s of stripe.checkout.sessions.list({ limit: 100, status: 'complete', ...back(3) })) {
      if (s.metadata?.type !== 'repair_payment' || !s.metadata.bookingId || s.payment_status !== 'paid' || !s.payment_intent) continue;
      const intent = typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent.id;
      if (!byIntent.has(intent)) refresh.set(intent, { stripe_session_id: s.id, booking_id: s.metadata.bookingId, paid_at: new Date(s.created * 1000).toISOString() });
    }
    const again = (intent: unknown) => { const id = typeof intent === 'string' ? intent : (intent as any)?.id; const r = byIntent.get(id); if (r) refresh.set(id, r); };
    for await (const r of stripe.refunds.list({ limit: 100, ...back(30) })) again(r.payment_intent);   // a refund can still fail weeks later
    for await (const d of stripe.disputes.list({ limit: 100, ...back(3) })) again(d.payment_intent);
    for (const r of known) if (r.fee_cents == null || (r.dispute_status && !SETTLED_DISPUTES.includes(r.dispute_status))) again(r.payment_intent_id);

    for (const group of chunks([...refresh], 5)) {
      const rows = (await Promise.all(group.map(async ([intent, r]) => {
        const pi = await stripe.paymentIntents.retrieve(intent, { expand: ['latest_charge.balance_transaction'] });
        const charge = pi.latest_charge as Stripe.Charge | null;
        if (!charge || pi.currency !== 'nzd') return null;
        const settled = charge.balance_transaction as Stripe.BalanceTransaction | null;
        const dispute = charge.disputed ? (await stripe.disputes.list({ payment_intent: intent, limit: 1 })).data[0] : null;
        return {
          stripe_session_id: r.stripe_session_id, payment_intent_id: intent, booking_id: r.booking_id, gross_cents: pi.amount_received, refunded_cents: charge.amount_refunded,
          fee_cents: settled?.currency === 'nzd' ? settled.fee : null, dispute_status: dispute?.status ?? null, paid_at: new Date(charge.created * 1000).toISOString(), synced_at: new Date().toISOString(),
        };
      }))).filter(Boolean);
      if (rows.length) must(await db().from('payout_receipts').upsert(rows, { onConflict: 'stripe_session_id' }));
    }
    must(await db().from('payout_settings').update({ synced_to: startedAt.toISOString() }).eq('id', true));
  }

  // ── The weekly report ──
  async function weeklyReport(weekEnding: string) {
    await syncReceipts();
    const [receipts, lines] = await Promise.all([
      every(() => db().from('payout_receipts').select('*').order('stripe_session_id')) as Promise<Receipt[]>,
      every(() => db().from('payout_lines').select('stripe_session_id, amount_cents, payout_runs!inner(status)').neq('payout_runs.status', 'cancelled').order('run_id').order('stripe_session_id')),
    ]);
    const paid = new Map<string, number>();
    for (const l of lines) paid.set(l.stripe_session_id, (paid.get(l.stripe_session_id) ?? 0) + l.amount_cents);
    const bookings = new Map<string, BookingRow>();
    for (const ids of chunks([...new Set(receipts.map(r => r.booking_id))], 100)) for (const column of ['id', 'transaction_id'])
      for (const b of must<any[]>(await db().from('bookings').select('id, transaction_id, mechanic_id, status, completed_at, vehicle_rego').in(column, ids))) bookings.set(b.id, b);
    const { workshops, held } = workOutOwed(receipts, [...bookings.values()], paid, weekEnding);

    const shops = [...new Set([...workshops, ...held].map(w => w.mechanic_id).filter(Boolean) as string[])];
    const names = new Map<string, string>(), accounts = new Map<string, any>();
    for (const ids of chunks(shops, 100)) for (const p of must<any[]>(await db().from('profiles').select('id, name').in('id', ids))) names.set(p.id, p.name || 'Unnamed workshop');
    for (const w of workshops) accounts.set(w.mechanic_id, names.has(w.mechanic_id) ? await accountFor(w.mechanic_id) : null);
    return {
      weekEnding,
      workshops: workshops.map(w => {
        const a = accounts.get(w.mechanic_id);
        const problem = !a ? 'Workshop no longer exists' : w.net_cents <= 0 ? 'Nothing to pay: carried to next week' : !a.bank_account_number ? 'No bank account yet' : !a.bank_verified_at ? 'Bank account needs checking' : null;
        return { ...w, name: names.get(w.mechanic_id) ?? 'Unknown workshop', accountNo: a?.account_no ?? '', bankName: a?.bank_account_name ?? null, bankNumber: a?.bank_account_number ?? null, bankUpdatedAt: a?.bank_updated_at ?? null, problem };
      }).sort((a, b) => a.name.localeCompare(b.name)),
      held: held.map(h => ({ ...h, name: (h.mechanic_id && names.get(h.mechanic_id)) || 'Unknown workshop' })),
    };
  }

  app.get('/api/admin/payouts', route(async (req, res) => {
    await admin(req);
    const weekEnding = req.query.weekEnding || lastWeekEnding();
    if (!isFinishedWeek(weekEnding)) throw new Refused(400, 'Choose a Sunday that has already passed.');
    const report = await weeklyReport(weekEnding);
    const [settings, runs, toCheck] = await Promise.all([
      db().from('payout_settings').select('payer_name, payer_account, accounts_email').single().then(must),
      db().from('payout_runs').select('id, week_ending, status, created_by, created_at, closed_by, closed_at, payout_items(mechanic_id, workshop_name, account_no, bank_account_name, bank_account_number, jobs, gross_cents, refunded_cents, fee_cents, adjustment_cents, net_cents)').order('created_at', { ascending: false }).limit(20).then(must),
      db().from('workshop_payout_accounts').select('mechanic_id, account_no, bank_account_name, bank_account_number, bank_updated_at, profiles(name, legal_name, phone)').not('bank_account_number', 'is', null).is('bank_verified_at', null).order('bank_updated_at').then(must),
    ]);
    res.json({ ...report, latestWeek: lastWeekEnding(), today: nzToday(), settings, runs, toCheck });
  }));

  app.post('/api/admin/payouts/check-bank', route(async (req, res) => {
    const who = await admin(req);
    const { mechanicId, bankNumber } = req.body ?? {};
    // Matching on the number means a change made while the admin was looking can't be waved through.
    const done = must<any[]>(await db().from('workshop_payout_accounts').update({ bank_verified_at: new Date().toISOString(), bank_verified_by: who })
      .eq('mechanic_id', String(mechanicId)).eq('bank_account_number', String(bankNumber)).select('mechanic_id'));
    if (!done.length) throw new Refused(409, 'The bank details changed while you were looking. Reload and check again.');
    await audit(who, 'bank_checked', { mechanic_id: mechanicId, detail: { number: maskAccount(bankNumber) } });
    res.json({ success: true });
  }));

  app.post('/api/admin/payouts/settings', route(async (req, res) => {
    const who = await admin(req);
    const payer_name = String(req.body?.payerName ?? '').trim().slice(0, 30);
    const accounts_email = String(req.body?.accountsEmail ?? '').trim();
    const parsed = parseNzAccount(req.body?.payerAccount);
    if (!payer_name) throw new Refused(400, 'Enter the name on the account Torqued pays from.');
    if ('error' in parsed) throw new Refused(400, parsed.error);
    if (accounts_email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(accounts_email)) throw new Refused(400, "That email address doesn't look right.");
    must(await db().from('payout_settings').update({ payer_name, payer_account: parsed.number, accounts_email: accounts_email || null }).eq('id', true));
    await audit(who, 'settings_changed', { detail: { payer: maskAccount(parsed.number), accounts_email } });
    res.json({ success: true });
  }));

  app.post('/api/admin/payouts/runs', route(async (req, res) => {
    const who = await admin(req);
    const weekEnding = req.body?.weekEnding;
    if (!isFinishedWeek(weekEnding)) throw new Refused(400, 'Choose a Sunday that has already passed.');
    const ready = (await weeklyReport(weekEnding)).workshops.filter(w => !w.problem);
    if (!ready.length) throw new Refused(400, 'No workshops are ready to pay.');
    const { data: id, error } = await db().rpc('create_payout_run', {
      p_week_ending: weekEnding, p_actor: who,
      p_items: ready.map(w => ({ mechanic_id: w.mechanic_id, workshop_name: w.name, account_no: w.accountNo, bank_account_name: w.bankName, bank_account_number: w.bankNumber, jobs: w.jobs, gross_cents: w.gross_cents, refunded_cents: w.refunded_cents, fee_cents: w.fee_cents, adjustment_cents: w.adjustment_cents, net_cents: w.net_cents })),
      p_lines: ready.flatMap(w => w.lines.map(l => ({ mechanic_id: l.mechanic_id, stripe_session_id: l.stripe_session_id, booking_id: l.booking_id, amount_cents: l.amount_cents, already_paid_cents: l.already_paid_cents }))),
    });
    if (error?.code === '23505') throw new Refused(409, 'Finish or cancel the payout already in progress first.');
    if (/payout_changed/.test(error?.message || '')) throw new Refused(409, 'Something changed while this was being prepared. Reload and try again.');
    must({ data: id, error });
    await audit(who, 'run_created', { run_id: id, detail: { weekEnding, workshops: ready.length, total_cents: ready.reduce((t, w) => t + w.net_cents, 0) } });
    res.json({ id });
  }));

  app.get('/api/admin/payouts/runs/:id/file', route(async (req, res) => {
    const who = await admin(req);
    const payDate = String(req.query.payDate || nzToday());
    const latest = new Date(Date.now() + 31 * DAY).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payDate) || Number.isNaN(Date.parse(payDate)) || payDate < nzToday() || payDate > latest) throw new Refused(400, 'Choose a payment date from today to a month away.');
    const run = must<any>(await db().from('payout_runs').select('*, payout_items(*)').eq('id', req.params.id).maybeSingle());
    if (run?.status !== 'draft') throw new Refused(409, 'Bank files are only for a payout in progress, so nothing is paid twice.');
    const s = must<any>(await db().from('payout_settings').select('payer_name, payer_account').single());
    if (!s.payer_name || !s.payer_account) throw new Refused(400, 'Add the account Torqued pays from first.');
    const current = must<any[]>(await db().from('workshop_payout_accounts').select('mechanic_id, bank_account_name, bank_account_number, bank_verified_at').in('mechanic_id', run.payout_items.map((i: any) => i.mechanic_id)));
    const moved = run.payout_items.filter((i: any) => !current.some(c => c.mechanic_id === i.mechanic_id && c.bank_account_number === i.bank_account_number && c.bank_account_name === i.bank_account_name && c.bank_verified_at));
    if (moved.length) throw new Refused(409, `${moved.map((i: any) => i.workshop_name).join(', ')} changed bank details after this payout was prepared. Cancel it, check the new details, then prepare it again.`);
    const file = deskbankFile({ name: s.payer_name, account: s.payer_account }, [...run.payout_items].sort((a: any, b: any) => a.account_no.localeCompare(b.account_no)), run.week_ending, payDate);
    await audit(who, 'bank_file_downloaded', { run_id: run.id, detail: { payDate } });
    res.type('text/csv').attachment(`Torqued-Deskbank-${run.week_ending}.csv`).send(file);
  }));

  app.post('/api/admin/payouts/runs/:id/:action(paid|cancelled)', route(async (req, res) => {
    const who = await admin(req);
    const closed = must<any[]>(await db().from('payout_runs').update({ status: req.params.action, closed_by: who, closed_at: new Date().toISOString() }).eq('id', req.params.id).eq('status', 'draft').select('id'));
    if (!closed.length) throw new Refused(409, 'This payout is already finished.');
    await audit(who, `run_${req.params.action}`, { run_id: req.params.id });
    res.json({ success: true });
  }));

  /** Emails accounts once a week, from the daily cron. Sunday 21:00 UTC is Monday morning in New Zealand. */
  return async function emailWeeklyReport(): Promise<string> {
    try {
      const weekEnding = lastWeekEnding();
      const s = must<any>(await db().from('payout_settings').select('accounts_email, last_report_week').single());
      if (!s.accounts_email || s.last_report_week === weekEnding) return 'not due';
      const { workshops, held } = await weeklyReport(weekEnding);
      const total = workshops.filter(w => w.net_cents > 0).reduce((t, w) => t + w.net_cents, 0);
      const cell = (v: string, right = false) => `<td style="padding:6px 8px;border-bottom:1px solid #e8e4df;text-align:${right ? 'right' : 'left'};">${v}</td>`;
      await sendEmail(s.accounts_email, `Workshop payouts: ${money(total)} for week ending ${nzDate(weekEnding)}`, 'Weekly workshop payouts', [
        `Torqued owes workshops <b>${money(total)}</b> for the week ending ${nzDate(weekEnding)}.`,
        ...(workshops.length ? [`<table width="100%" cellpadding="0" cellspacing="0"><tr>${cell('<b>Workshop</b>')}${cell('<b>Account</b>')}${cell('<b>Jobs</b>', true)}${cell('<b>Collected</b>', true)}${cell('<b>Owed</b>', true)}</tr>${
          workshops.map(w => `<tr>${cell(`${esc(w.name)}${w.problem ? `<br><span style="color:#b45309;">${esc(w.problem)}</span>` : ''}`)}${cell(esc(w.accountNo))}${cell(String(w.jobs), true)}${cell(money(w.gross_cents), true)}${cell(money(w.net_cents), true)}</tr>`).join('')}</table>`] : []),
        ...(held.length ? [`${held.length} payment${held.length === 1 ? ' is' : 's are'} on hold.`] : []),
        'Bank account numbers are never emailed. Open <a href="https://torqued.site/admin">the admin portal</a>, then Payouts, to check details and download the bank file.',
      ]);
      must(await db().from('payout_settings').update({ last_report_week: weekEnding }).eq('id', true));
      return 'sent';
    } catch (e) { console.error('[payouts] weekly email:', (e as Error).message); return 'failed'; }
  };
}
