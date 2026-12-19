// Business account statements: exported or emailed on demand, and sent automatically at the
// start of each month for the month before.
import type express from 'express';
import { jsPDF } from 'jspdf';
import { addMonths, buildStatement, dueFor, monthOf, worthSending, type Charge, type Credit, type Statement } from '../lib/statements.js';

interface Deps {
  getSupabaseAdmin: () => any;
  paymentSummary: (row: any) => { total: number; accountShare: number; payments: any[] };
  nzToday: () => string;
  /** null when email isn't set up. */
  mailer: () => null | ((mail: { to: string; replyTo?: string; subject: string; heading: string; paragraphs: string[]; attachment: { filename: string; content: Buffer } }) => Promise<void>);
}

const SEND_DAYS = 7;   // the 1st, with a few days' grace if a run is missed or an email fails
const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const nzDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
export const monthName = (period: string) => new Date(`${period}-01T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const nzDateOf = (stamp: string) => /^\d{4}-\d{2}-\d{2}$/.test(stamp) ? stamp
  : new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(stamp));
const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '').replace(/^64/, '0');
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

async function every(query: () => any): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query().range(from, from + 999);
    if (error) throw Object.assign(new Error(error.message), { code: error.code });
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) return out;
  }
}

/** This account's part in a job: what of it they're billed, and which payments on it are theirs.
 *  A job billed to someone else (an insurer, a business) leaves its contact only any excess. */
function shareOf(account: any, row: any, summarise: Deps['paymentSummary']): { amount: number; payments: any[] } | null {
  if (['cancelled', 'declined'].includes(row.status)) return null;
  const billTo = row.quote_items?.meta?.billTo;
  const email = String(account.email || '').toLowerCase().trim();
  const phone = digits(account.phone);
  const contact = !!row.is_cold_quote
    && ((!!email && String(row.email || '').toLowerCase().trim() === email) || (phone.length >= 7 && digits(row.customer_phone) === phone));
  const billed = !!billTo && billTo.accountId === account.id;
  if (!billed && !contact) return null;
  const s = summarise(row);
  if (!billTo) return { amount: s.total, payments: s.payments };
  const theirs = (billed ? s.accountShare : 0) + (contact ? s.total - s.accountShare : 0);
  return { amount: Math.round(theirs * 100) / 100, payments: s.payments.filter((p: any) => p.payer === 'account' ? billed : contact) };
}

/** The jobs this account owes for: jobs billed to it, and the business's own phone and walk-in jobs. */
export function chargesFor(account: any, bookings: any[], summarise: Deps['paymentSummary']): Charge[] {
  const out: Charge[] = [];
  for (const row of bookings) {
    const meta = row.quote_items?.meta || {};
    const share = shareOf(account, row, summarise);
    if (!share || !(share.amount > 0)) continue;
    if (!meta.invoicedAt && row.status !== 'completed') continue;   // a quote isn't a debt
    const amount = share.amount;
    const chargedOn = nzDateOf(String(meta.invoicedAt || row.completed_at || row.date || row.created_at));
    const payments = share.payments
      .map((p: any) => ({ date: nzDateOf(String(p.at || chargedOn)), amount: Number(p.amount) || 0, method: String(p.method || 'payment') }));
    // Paid online before payments were itemised.
    if (row.payment_status === 'confirmed' && meta.paidVia !== 'ledger') payments.splice(0, payments.length, { date: chargedOn, amount, method: 'online' });
    out.push({ ref: meta.invoiceNo || `INV-${String(row.id).toUpperCase().slice(-8)}`, rego: row.vehicle_rego || null, chargedOn,
      due: meta.invoiceDue || dueFor(account, chargedOn), amount, payments });
  }
  return out;
}

const creditsFrom = (rows: any[]): Credit[] => rows.filter(r => !r.voided_at)
  .map(r => ({ date: nzDateOf(String(r.at)), amount: Number(r.amount) || 0, method: String(r.method || 'payment') }));

/** The two figures on the account: money received, and what's owed (below zero = in credit). */
export function accountPosition(account: any, bookings: any[], credits: any[], summarise: Deps['paymentSummary']) {
  const cents = (n: number) => Math.round(n * 100);
  const held = creditsFrom(credits).reduce((t, c) => t + cents(c.amount), 0);
  let paid = held;
  for (const row of bookings) {
    // Deposits on open quotes count as money received, though nothing is owed on them yet.
    paid += (shareOf(account, row, summarise)?.payments ?? []).reduce((t: number, p: any) => t + cents(Number(p.amount) || 0), 0);
  }
  const owed = chargesFor(account, bookings, summarise).reduce((t, c) => t + cents(c.amount) - c.payments.reduce((x, p) => x + cents(p.amount), 0), 0);
  return { paid: paid / 100, balance: (owed - held) / 100 };
}

export function statementPdf(st: Statement, account: any, workshop: any): Buffer {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const F = 'helvetica';
  const ink = () => doc.setTextColor(21, 4, 2), grey = () => doc.setTextColor(110, 110, 110);
  doc.setFillColor(255, 24, 0); doc.rect(0, 0, 210, 3, 'F');
  doc.setFont(F, 'bold'); doc.setFontSize(18); ink(); doc.text(String(workshop?.name || 'Workshop'), 15, 20);
  doc.setFont(F, 'normal'); doc.setFontSize(8.5); grey();
  [workshop?.address, workshop?.phone, workshop?.email, workshop?.nzbn ? `NZBN ${workshop.nzbn}` : null].filter(Boolean).forEach((l, i) => doc.text(String(l), 15, 26 + i * 4.5));
  doc.setFont(F, 'bold'); doc.setFontSize(14); doc.setTextColor(255, 24, 0); doc.text('STATEMENT', 195, 20, { align: 'right' });
  doc.setFont(F, 'normal'); doc.setFontSize(9);
  [['Period', `${nzDate(st.start)} – ${nzDate(st.end)}`], ['Issued', nzDate(st.issued)], ['Pay by', st.payBy ? nzDate(st.payBy) : '—']].forEach(([k, v], i) => {
    grey(); doc.text(k, 130, 27 + i * 5); ink(); doc.text(v, 195, 27 + i * 5, { align: 'right' });
  });

  let y = 50;
  doc.setDrawColor(226, 232, 240); doc.line(15, y, 195, y); y += 7;
  ink(); doc.setFont(F, 'bold'); doc.text('TO', 15, y); y += 5; doc.setFont(F, 'normal');
  const business = account.legal_name || account.company;
  [business || account.name, business && account.name && account.name !== business ? `Attn: ${account.name}` : null,
    ...String(account.bill_to_address || '').split(/\n|,\s*/), account.nzbn ? `NZBN ${account.nzbn}` : null, account.email]
    .filter(Boolean).slice(0, 7).forEach(l => { doc.text(String(l), 15, y); y += 4.6; });
  y += 4;

  const boxes: [string, string][] = [['Opening balance', money(st.opening)], ['Invoiced', money(st.charged)], ['Payments', money(st.paid)], [st.closing < 0 ? 'In credit' : 'Balance due', money(Math.abs(st.closing))]];
  boxes.forEach(([k, v], i) => {
    const x = 15 + i * 45.5;
    doc.setFillColor(247, 247, 249); doc.rect(x, y, 43.5, 16, 'F');
    doc.setFontSize(7.5); grey(); doc.text(k.toUpperCase(), x + 3, y + 5.5);
    doc.setFontSize(12); doc.setFont(F, 'bold'); if (i === 3) doc.setTextColor(255, 24, 0); else ink();
    doc.text(v, x + 3, y + 12.5); doc.setFont(F, 'normal');
  });
  y += 24;
  if (st.overdue > 0) { doc.setFontSize(9); doc.setTextColor(176, 0, 32); doc.setFont(F, 'bold'); doc.text(`${money(st.overdue)} of this is overdue.`, 15, y); doc.setFont(F, 'normal'); y += 7; }

  const newPage = (need: number) => { if (y + need > 272) { doc.addPage(); y = 20; } };
  const head = (cols: [string, number, boolean?][]) => {
    doc.setFillColor(247, 247, 249); doc.rect(15, y - 5, 180, 8, 'F'); doc.setFontSize(8); doc.setFont(F, 'bold'); ink();
    cols.forEach(([t, x, right]) => doc.text(t, x, y, right ? { align: 'right' } : undefined)); doc.setFont(F, 'normal'); y += 8;
  };
  doc.setFontSize(10); doc.setFont(F, 'bold'); ink(); doc.text('Activity', 15, y); y += 9;
  head([['Date', 18], ['Invoice', 44], ['Details', 74], ['Invoiced', 144, true], ['Paid', 167, true], ['Balance', 192, true]]);
  doc.setFontSize(8.5);
  doc.text('Opening balance', 74, y); doc.text(money(st.opening), 192, y, { align: 'right' }); y += 5.5;
  for (const l of st.lines) {
    newPage(6);
    ink(); doc.text(nzDate(l.date), 18, y); doc.text(l.ref, 44, y); doc.text(doc.splitTextToSize(l.description, 52)[0], 74, y);
    if (l.charge) doc.text(money(l.charge), 144, y, { align: 'right' });
    if (l.payment) doc.text(money(l.payment), 167, y, { align: 'right' });
    doc.text(money(l.balance), 192, y, { align: 'right' }); y += 5.5;
  }
  if (st.outstanding.length) {
    y += 8; newPage(24);
    doc.setFontSize(10); doc.setFont(F, 'bold'); ink(); doc.text('Still to be paid', 15, y); y += 9;
    head([['Invoice', 18], ['Invoiced', 55], ['Vehicle', 92], ['Due', 130], ['Outstanding', 192, true]]);
    doc.setFontSize(8.5);
    for (const o of st.outstanding) {
      newPage(6);
      ink(); doc.text(o.ref, 18, y); doc.text(nzDate(o.chargedOn), 55, y); doc.text(o.rego || '—', 92, y);
      if (o.due && o.due < st.issued) doc.setTextColor(176, 0, 32);
      doc.text(o.due ? nzDate(o.due) : 'Per claim', 130, y); ink(); doc.text(money(o.remaining), 192, y, { align: 'right' }); y += 5.5;
    }
  }
  y += 8; newPage(16);
  doc.setFontSize(9); doc.setFont(F, 'bold'); ink(); doc.text('Payment', 15, y); y += 5; doc.setFont(F, 'normal'); doc.setFontSize(8.5);
  [st.payBy ? `Please pay ${money(st.closing)} by ${nzDate(st.payBy)} (${st.payByNote.toLowerCase()}).` : `${st.payByNote}.`,
    `Quote the invoice number as your reference. Questions: contact ${workshop?.name || 'the workshop'}${workshop?.phone ? ` on ${workshop.phone}` : ''}.`,
    account.manual_terms || null].filter(Boolean).forEach(t => { const w = doc.splitTextToSize(String(t), 180); newPage(w.length * 4.4); doc.text(w, 15, y); y += w.length * 4.4 + 1; });
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(150, 150, 150); doc.text(`Statement issued via Torqued. Tax invoices show GST. Page ${i} of ${pages}.`, 15, 287); }
  return Buffer.from(doc.output('arraybuffer'));
}

export function statementRoutes(app: express.Express, { getSupabaseAdmin, paymentSummary, nzToday, mailer }: Deps) {
  const bookingsOf = (db: any, mechanicId: string) => every(() => db.from('bookings').select('*').eq('mechanic_id', mechanicId).order('id'));
  const workshopOf = async (db: any, id: string) => (await db.from('profiles').select('*').eq('id', id).maybeSingle()).data;
  // Empty before migration 089, so statements still work without it.
  const creditRows = async (db: any, accountId: string): Promise<any[]> => (await db.from('account_credits').select('*').eq('account_id', accountId).order('at', { ascending: false })).data ?? [];
  const ownAccount = async (db: any, id: unknown, mechanicId: unknown) => {
    const { data } = id ? await db.from('customer_accounts').select('*').eq('id', String(id)).maybeSingle() : { data: null };
    return data && String(data.mechanic_id) === String(mechanicId) ? data : null;
  };
  const position = async (db: any, account: any) => {
    const credits = await creditRows(db, account.id);
    return { ...accountPosition(account, await bookingsOf(db, account.mechanic_id), credits, paymentSummary),
      credits: credits.map(c => ({ id: c.id, amount: Number(c.amount), method: c.method, note: c.note, at: c.at, voided: !!c.voided_at })) };
  };
  const NOT_READY = 'Account credit needs a database update first (migration 089).';
  const METHODS = ['cash', 'eftpos', 'bank_transfer', 'internal', 'other'];

  app.get('/api/mechanic/account-summary', async (req, res) => {
    try {
      const db = getSupabaseAdmin();
      if (!db) return res.status(503).json({ error: 'Database not configured' });
      const account = await ownAccount(db, req.query.accountId, req.query.mechanicId);
      if (!account) return res.status(404).json({ error: 'Account not found' });
      res.json(await position(db, account));
    } catch (e) {
      console.error('[account-summary]', (e as Error).message);
      res.status(500).json({ error: 'Could not load the account' });
    }
  });

  // Credit paid onto the account. A customer without an account gets one to hold it.
  app.post('/api/mechanic/account-credit', async (req, res) => {
    try {
      const { mechanicId, accountId, customer, method, note } = req.body || {};
      const amount = Math.round(Number(req.body?.amount) * 100) / 100;
      if (!(amount > 0) || amount > 100000) return res.status(400).json({ error: 'Enter an amount greater than $0.' });
      if (!METHODS.includes(method)) return res.status(400).json({ error: 'Choose how it was paid.' });
      const db = getSupabaseAdmin();
      if (!db) return res.status(503).json({ error: 'Database not configured' });
      const ready = await db.from('account_credits').select('id').limit(1);
      if (ready.error) return res.status(503).json({ error: NOT_READY });
      let account = await ownAccount(db, accountId, mechanicId);
      if (accountId && !account) return res.status(404).json({ error: 'Account not found' });
      if (!account) {
        const text = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n) || null;
        const name = text(customer?.name, 120) || text(customer?.email, 120) || text(customer?.phone, 40);
        if (!name) return res.status(400).json({ error: 'Add the customer’s name first.' });
        const made = await db.from('customer_accounts').insert({ mechanic_id: mechanicId, customer_type: 'individual', name,
          email: text(customer?.email, 200)?.toLowerCase() ?? null, phone: text(customer?.phone, 40),
          regos: (Array.isArray(customer?.regos) ? customer.regos : []).map((r: unknown) => String(r).toUpperCase().trim()).filter(Boolean).slice(0, 50) }).select('*').single();
        if (made.error) throw new Error(made.error.message);
        account = made.data;
      }
      const saved = await db.from('account_credits').insert({ mechanic_id: mechanicId, account_id: account.id, amount, method, note: String(note ?? '').trim().slice(0, 300) || null });
      if (saved.error) throw new Error(saved.error.message);
      res.json({ account, ...(await position(db, account)) });
    } catch (e) {
      console.error('[account-credit]', (e as Error).message);
      res.status(500).json({ error: 'Could not add the credit' });
    }
  });

  app.post('/api/mechanic/account-credit/void', async (req, res) => {
    try {
      const { mechanicId, id } = req.body || {};
      const db = getSupabaseAdmin();
      if (!db) return res.status(503).json({ error: 'Database not configured' });
      const found = await db.from('account_credits').update({ voided_at: new Date().toISOString() })
        .eq('id', String(id)).eq('mechanic_id', String(mechanicId)).is('voided_at', null).select('account_id');
      if (found.error) return res.status(503).json({ error: NOT_READY });
      if (!found.data?.length) return res.status(404).json({ error: 'Credit not found' });
      const account = await ownAccount(db, found.data[0].account_id, mechanicId);
      res.json(await position(db, account));
    } catch (e) {
      console.error('[account-credit/void]', (e as Error).message);
      res.status(500).json({ error: 'Could not remove the credit' });
    }
  });
  const fileName = (account: any, period: string) => `Statement-${String(account.company || account.legal_name || account.name || 'account').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}-${period}.pdf`;

  async function send(account: any, workshop: any, st: Statement, pdf: Buffer): Promise<{ sentTo: string } | { reason: string }> {
    if (!account.email) return { reason: 'No email address on this account. Add one, or download the PDF.' };
    const mail = mailer();
    if (!mail) return { reason: 'Email isn’t set up on the server. Download the PDF instead.' };
    const running = st.issued === st.end;
    try {
      await mail({
        to: account.email, replyTo: workshop?.email || undefined,
        subject: `Statement ${running ? `to ${nzDate(st.end)}` : `for ${monthName(st.period)}`} from ${workshop?.name || 'your workshop'}`,
        heading: 'Your account statement',
        paragraphs: [
          `Attached is your statement from <strong>${esc(workshop?.name || 'your workshop')}</strong> for ${esc(running ? `${monthName(st.period)} so far` : monthName(st.period))}.`,
          st.payBy ? `Balance due: <strong>${money(st.closing)}</strong> (GST incl.)<br/>Please pay by <strong>${nzDate(st.payBy)}</strong>.` : st.closing < 0 ? `Your account is <strong>${money(-st.closing)}</strong> in credit.` : `Balance: <strong>${money(st.closing)}</strong>. ${esc(st.payByNote)}.`,
          ...(st.overdue > 0 ? [`<strong>${money(st.overdue)}</strong> of this is overdue.`] : []),
        ],
        attachment: { filename: fileName(account, st.period), content: pdf },
      });
      return { sentTo: account.email };
    } catch (e) {
      console.warn('[statement email]', (e as Error).message);
      return { reason: 'The email could not be delivered. Download the PDF instead.' };
    }
  }

  // ── On demand. Behind the /api/mechanic guard, which sets the workshop's own id. ──
  app.post('/api/mechanic/account-statement', async (req, res) => {
    try {
      const { mechanicId, accountId, email } = req.body || {};
      const db = getSupabaseAdmin();
      if (!db) return res.status(503).json({ error: 'Database not configured' });
      const { data: account } = await db.from('customer_accounts').select('*').eq('id', String(accountId || '')).maybeSingle();
      if (!account || String(account.mechanic_id) !== String(mechanicId)) return res.status(404).json({ error: 'Account not found' });
      if (account.customer_type !== 'business') return res.status(400).json({ error: 'Statements are for business accounts.' });
      const today = nzToday();
      const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.body.period) && req.body.period <= monthOf(today) ? req.body.period : monthOf(today);
      const st = buildStatement(chargesFor(account, await bookingsOf(db, account.mechanic_id), paymentSummary), account, period, today, creditsFrom(await creditRows(db, account.id)));
      const workshop = await workshopOf(db, account.mechanic_id);
      const pdf = statementPdf(st, account, workshop);
      let sent: { sentTo?: string; reason?: string } = {};
      if (email) {
        sent = await send(account, workshop, st, pdf);
        // A finished month sent by hand isn't sent again on the 1st. (Fails harmlessly before migration 089.)
        if (sent.sentTo && period < monthOf(today)) await db.from('account_statements').upsert(
          { mechanic_id: account.mechanic_id, account_id: account.id, period, sent_to: sent.sentTo, closing_cents: Math.round(st.closing * 100) }, { onConflict: 'account_id,period' });
      }
      res.json({ filename: fileName(account, period), pdfBase64: pdf.toString('base64'), emailed: !!sent.sentTo, sentTo: sent.sentTo ?? null, reason: sent.reason ?? null,
        closing: st.closing, overdue: st.overdue, payBy: st.payBy });
    } catch (e) {
      console.error('[account-statement]', (e as Error).message);
      res.status(500).json({ error: 'Could not create the statement' });
    }
  });

  // ── Start of the month: last month's statement to every business account that wants one ──
  return async function sendMonthlyStatements() {
    const db = getSupabaseAdmin();
    const today = nzToday();
    if (!db || Number(today.slice(8)) > SEND_DAYS) return { sent: 0 };
    const period = addMonths(monthOf(today), -1);
    // Without the record of what's been sent (migration 089) nothing goes out, or it could go daily.
    const done = await db.from('account_statements').select('account_id').eq('period', period);
    if (done.error) return { sent: 0, skipped: 'migration 089 not run' };
    const already = new Set((done.data ?? []).map((r: any) => r.account_id));
    const accounts = (await every(() => db.from('customer_accounts').select('*').eq('customer_type', 'business').order('id')))
      .filter(a => a.email && a.auto_statement !== false && !already.has(a.id));
    const books = new Map<string, any[]>(), shops = new Map<string, any>();
    let sent = 0, failed = 0;
    for (const account of accounts) {
      try {
        const id = String(account.mechanic_id);
        if (!shops.has(id)) shops.set(id, await workshopOf(db, id));
        const workshop = shops.get(id);
        if (workshop?.role !== 'mechanic' || !workshop.subscription_active) continue;
        if (!books.has(id)) books.set(id, await bookingsOf(db, id));
        const st = buildStatement(chargesFor(account, books.get(id)!, paymentSummary), account, period, today, creditsFrom(await creditRows(db, account.id)));
        if (!worthSending(st)) continue;
        // Claim the month first, so two runs can't both send it.
        const claim = await db.from('account_statements').insert({ mechanic_id: id, account_id: account.id, period, sent_to: account.email, closing_cents: Math.round(st.closing * 100) });
        if (claim.error) continue;
        const out = await send(account, workshop, st, statementPdf(st, account, workshop));
        if ('sentTo' in out) sent++;
        else { failed++; await db.from('account_statements').delete().eq('account_id', account.id).eq('period', period); }   // try again tomorrow
      } catch (e) { failed++; console.error('[monthly statement]', account.id, (e as Error).message); }
    }
    return { sent, failed, period };
  };
}
