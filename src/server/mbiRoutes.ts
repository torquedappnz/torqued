// Mechanical breakdown insurance (MBI): customer quotes, policies and claims, and the admin side
// (settings, policies, claim decisions, the insurer's invoice).
//
// It stays hidden until an admin switches it on (mbi_settings.enabled). Before that, every customer
// route answers 404 unless the request carries a signed-in admin's key in `X-Admin-Key`, so the pages
// can be tried by staff without anyone else being able to find them.
import type express from 'express';
import {
  CLAIM_LABEL, COVER_CONDITIONS, COVER_EXCLUSIONS, DEFAULT_RATES, EXCESSES, PAY_PLANS, TERMS,
  allOptions, claimSplit, claimableFrom, classifyCar, claimNumber, endDate, mergeRates, paymentSchedule, policyNumber,
  premiumFor, serviceEvidence, CLAIM_STATUSES,
  type CarFacts, type Excess, type PayPlan, type Rates, type Term,
} from '../lib/mbi.js';
import { conditionsOfCover, type CocPolicy } from '../lib/mbiWording.js';
import { renderCoc } from '../lib/mbiPdf.js';
import { Refused, route } from './shared.js';

export interface MbiDeps {
  getSupabaseAdmin: () => any;
  /** True for the master key or a live admin session token. */
  staffKeyValid: (key: string) => boolean;
  requireCustomer: express.RequestHandler;
  customerOf: (req: express.Request) => { ownerId: string; email: string };
  lookupPlateData: (plate: string) => Promise<{ make: string; model: string; year: number; variant: string; fuelType: string | null; engineCc: number | null; latestOdometer: number | null } | null>;
  mergeQuoteMeta: (supabase: any, bookingId: string, patch: Record<string, any>, items?: Record<string, any> | null) => Promise<any>;
  quoteTotalOf: (row: any) => number;
  /** The Torqued logo as a data URL, or null. */
  torquedLogo: () => Promise<string | null>;
  buildBookingPdf: (supabase: any, row: any, o: { invoice: boolean; isPublic?: boolean; billTo?: any; dueDate?: string | null; invoiceNo?: string }) => Promise<Buffer>;
}

const NOT_READY = 'Insurance isn’t set up yet (database migration 091).';
const today = () => new Date().toISOString().slice(0, 10);
const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const MISSING = ['42P01', '42703', 'PGRST205', 'PGRST204'];

export function mbiRoutes(app: express.Express, deps: MbiDeps) {
  const db = () => { const s = deps.getSupabaseAdmin(); if (!s) throw new Refused(503, 'Database not configured'); return s; };
  const ok = <T,>(r: { data: T; error: any }): T => {
    if (!r.error) return r.data;
    if (MISSING.includes(r.error.code)) throw new Refused(503, NOT_READY);
    throw new Error(r.error.message);
  };
  const staffOf = (req: express.Request) => deps.staffKeyValid(String(req.headers['x-admin-key'] || req.query.key || req.body?.key || ''));
  const requireStaff: express.RequestHandler = (req, res, next) => staffOf(req) ? next() : void res.status(401).json({ error: 'Unauthorized' });

  async function loadSettings(supabase: any) {
    const r = await supabase.from('mbi_settings').select('*').eq('id', 1).maybeSingle();
    if (r.error && MISSING.includes(r.error.code)) return { ready: false, enabled: false, underwriter: {} as any, rates: DEFAULT_RATES };
    if (r.error) throw new Error(r.error.message);
    return { ready: true, enabled: !!r.data?.enabled, underwriter: (r.data?.underwriter || {}) as any, rates: mergeRates(r.data?.rates) };
  }

  /** Customer routes: signed-in customer, and MBI either switched on or opened by staff. */
  const gate: express.RequestHandler[] = [deps.requireCustomer, async (req, res, next) => {
    try {
      const s = await loadSettings(db());
      if (!s.ready || (!s.enabled && !staffOf(req))) return void res.status(404).json({ error: 'Not found' });
      (req as any).mbi = { settings: s, preview: !s.enabled };
      next();
    } catch (e) {
      if (e instanceof Refused) return void res.status(e.status).json({ error: e.message });
      console.error('[mbi/gate]', (e as Error).message);
      res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  }];
  const mbiOf = (req: express.Request) => (req as any).mbi as { settings: Awaited<ReturnType<typeof loadSettings>>; preview: boolean };

  // What the screens may show of the rate card.
  const publicRates = (r: Rates) => ({ ...r });
  const nameOf = (s: { underwriter: any }) => str(s.underwriter?.name, 80) || 'our insurer';

  async function resolveCar(supabase: any, ownerId: string, rego: string, extra: { odometer?: number; use?: string }) {
    const plate = rego.toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{1,8}$/.test(plate)) throw new Refused(400, 'Enter a number plate.');
    const row = ok<any>(await supabase.from('vehicles').select('rego, make, model, year, variant, mileage, owner_id').eq('rego', plate).maybeSingle());
    if (row?.owner_id && row.owner_id !== ownerId) throw new Refused(403, 'This car is on another account. Ask the owner to arrange cover, or contact us.');
    let car: CarFacts & { rego: string }, isNew = false;
    if (row) {
      car = { rego: plate, make: row.make, model: row.model, variant: row.variant, year: row.year, odometer: Number(row.mileage) || null };
    } else {
      const found = await deps.lookupPlateData(plate);
      if (!found) throw new Refused(404, 'We couldn’t find that plate. Check it and try again.');
      car = { rego: plate, make: found.make, model: found.model, variant: found.variant, year: found.year, fuel: found.fuelType, engineCc: found.engineCc, odometer: found.latestOdometer };
      isNew = true;
    }
    if (extra.odometer && extra.odometer > 0) car.odometer = Math.round(extra.odometer);
    car.use = extra.use === 'commercial' ? 'commercial' : 'private';
    return { car, isNew };
  }

  const policyOut = (p: any) => ({
    id: p.id, number: policyNumber(Number(p.number)), rego: p.rego, car: [p.year, p.make, p.model].filter(Boolean).join(' '),
    tier: p.tier, european: p.european, turbo: p.turbo, hybrid: p.hybrid, excess: p.excess, term: p.term_years, plan: p.pay_plan,
    premium: Number(p.premium), instalment: p.instalment != null ? Number(p.instalment) : null, instalments: p.instalments,
    status: p.status, start: p.start_date, end: p.end_date, claimableFrom: p.claimable_from, test: !!p.is_test, createdAt: p.created_at,
  });
  const claimOut = (c: any, policy?: any) => ({
    id: c.id, number: claimNumber(Number(c.number)), policyId: c.policy_id, policyNumber: policy ? policyNumber(Number(policy.number)) : undefined,
    rego: c.rego, description: c.description, status: c.status, statusLabel: (CLAIM_LABEL as any)[c.status] || c.status,
    inspectionBookingId: c.inspection_booking_id, repairTotal: c.repair_total != null ? Number(c.repair_total) : null,
    insurerPays: c.insurer_pays != null ? Number(c.insurer_pays) : null, customerPays: c.customer_pays != null ? Number(c.customer_pays) : null,
    excess: c.excess != null ? Number(c.excess) : null, decisionNote: c.decision_note, decidedAt: c.decided_at, createdAt: c.created_at,
  });

  // ── Public: is it open? ────────────────────────────────────────────────────
  app.get('/api/mbi/status', route('mbi/status', async (req, res) => {
    const s = await loadSettings(db());
    res.json({ ready: s.ready, open: s.enabled, staff: staffOf(req) });
  }));

  // ── Customer ───────────────────────────────────────────────────────────────
  app.get('/api/mbi/overview', ...gate, route('mbi/overview', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req), { settings, preview } = mbiOf(req);
    const [policies, claims, garage] = await Promise.all([
      supabase.from('mbi_policies').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }),
      supabase.from('mbi_claims').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }),
      supabase.from('vehicles').select('rego, make, model, year, variant, mileage').eq('owner_id', ownerId),
    ]);
    const pols = ok<any[]>(policies), cars = ok<any[]>(garage) || [];
    const cls: any[] = [];
    for (const c of ok<any[]>(claims)) cls.push(await linkInspection(supabase, c));
    const byId = new Map(pols.map(p => [p.id, p]));
    res.json({
      preview, underwriter: nameOf(settings), rates: publicRates(settings.rates), conditions: COVER_CONDITIONS, exclusions: COVER_EXCLUSIONS,
      excesses: EXCESSES, terms: TERMS, plans: PAY_PLANS,
      garage: cars.map((v: any) => { const c = classifyCar({ make: v.make, model: v.model, variant: v.variant, year: v.year, odometer: v.mileage }, settings.rates); return { rego: v.rego, make: v.make, model: v.model, year: v.year, tier: c.tier, eligible: c.eligible, blockers: c.blockers }; }),
      policies: pols.map(policyOut), claims: cls.map(c => claimOut(c, byId.get(c.policy_id))),
    });
  }));

  app.post('/api/mbi/quote', ...gate, route('mbi/quote', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req), { settings } = mbiOf(req);
    const { car, isNew } = await resolveCar(supabase, ownerId, str(req.body?.rego, 12), { odometer: Number(req.body?.odometer), use: req.body?.use });
    const c = classifyCar(car, settings.rates);
    res.json({
      car: { rego: car.rego, make: car.make, model: car.model, variant: car.variant, year: car.year, odometer: car.odometer ?? null }, isNew,
      classification: c, options: c.eligible ? allOptions(c, settings.rates) : [], rates: publicRates(settings.rates),
    });
  }));

  app.post('/api/mbi/policies', ...gate, route('mbi/policies', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req), { settings, preview } = mbiOf(req);
    const excess = Number(req.body?.excess) as Excess, term = Number(req.body?.term) as Term, plan = String(req.body?.plan || 'lump') as PayPlan;
    if (!EXCESSES.includes(excess) || !TERMS.includes(term) || !PAY_PLANS.includes(plan)) throw new Refused(400, 'Choose an excess, a length of cover and how you’d like to pay.');
    const d = req.body?.declarations || {};
    if (!d.private || !d.serviced || !d.terms) throw new Refused(400, 'Please confirm the car is for private use, is serviced to the maker’s schedule, and that you accept the terms.');
    const { car, isNew } = await resolveCar(supabase, ownerId, str(req.body?.rego, 12), { odometer: Number(req.body?.odometer), use: 'private' });
    const c = classifyCar(car, settings.rates);
    if (!c.eligible) throw new Refused(422, c.blockers[0]);
    const dupe = ok<any[]>(await supabase.from('mbi_policies').select('id').eq('rego', car.rego).in('status', ['pending_underwriter', 'awaiting_payment', 'active']).limit(1));
    if (dupe?.length) throw new Refused(409, 'This car already has a policy.');
    if (isNew) {
      const added = await supabase.from('vehicles').upsert({ rego: car.rego, make: car.make || 'Unknown', model: car.model || 'Vehicle', year: car.year || new Date().getFullYear(), variant: car.variant || null, mileage: car.odometer || 0, owner_id: ownerId }, { onConflict: 'rego', ignoreDuplicates: true });
      if (added.error) throw new Error(added.error.message);
    }
    const opt = premiumFor(c, excess, term, settings.rates), sched = paymentSchedule(opt, plan);
    const inserted = ok<any>(await supabase.from('mbi_policies').insert({
      owner_id: ownerId, rego: car.rego, make: car.make, model: car.model, variant: car.variant, fuel: car.fuel ?? null, year: car.year, odometer: car.odometer ?? null,
      tier: c.tier, european: c.european, turbo: c.turbo, hybrid: c.hybrid, excess, term_years: term, pay_plan: plan,
      premium: sched.total, instalment: sched.count > 1 ? sched.today : null, instalments: sched.count > 1 ? sched.count : null,
      status: settings.enabled ? 'awaiting_payment' : 'pending_underwriter',
      declarations: { private: true, serviced: true, terms: true, at: new Date().toISOString() }, rates_snapshot: settings.rates, is_test: preview,
    }).select('*').single());
    res.status(201).json({ policy: policyOut(inserted), note: settings.enabled ? 'Pay to start your cover.' : 'Saved as a test policy. Cover can’t start until an insurer is signed up.' });
  }));

  app.post('/api/mbi/policies/:id/cancel', ...gate, route('mbi/cancel-policy', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', req.params.id).eq('owner_id', ownerId).maybeSingle());
    if (!p) throw new Refused(404, 'Policy not found.');
    if (!['pending_underwriter', 'awaiting_payment'].includes(p.status)) throw new Refused(409, 'To cancel a policy that has started, please contact us.');
    ok(await supabase.from('mbi_policies').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', p.id));
    res.json({ success: true });
  }));

  app.post('/api/mbi/claims', ...gate, route('mbi/claim', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req), { settings } = mbiOf(req);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', str(req.body?.policyId, 60)).eq('owner_id', ownerId).maybeSingle());
    if (!p) throw new Refused(404, 'Policy not found.');
    const description = str(req.body?.description, 2000);
    if (description.length < 10) throw new Refused(400, 'Tell us what’s going wrong with the car, with a few details.');
    if (!p.is_test) {
      if (p.status !== 'active') throw new Refused(409, 'This policy isn’t active, so a claim can’t be made yet.');
      if (p.claimable_from && today() < p.claimable_from) throw new Refused(409, `Claims open on ${p.claimable_from}, after the waiting period.`);
      if (p.end_date && today() > p.end_date) throw new Refused(409, 'This policy has ended.');
    } else if (p.status === 'cancelled') throw new Refused(409, 'This policy was cancelled.');
    const c = ok<any>(await supabase.from('mbi_claims').insert({ policy_id: p.id, owner_id: ownerId, rego: p.rego, description, status: 'lodged', excess: p.excess }).select('*').single());
    res.status(201).json({ claim: claimOut(c, p), inspectionFee: 99, underwriter: nameOf(settings) });
  }));

  app.post('/api/mbi/claims/:id/inspection', ...gate, route('mbi/claim-inspection', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req);
    const c = ok<any>(await supabase.from('mbi_claims').select('*').eq('id', req.params.id).eq('owner_id', ownerId).maybeSingle());
    if (!c) throw new Refused(404, 'Claim not found.');
    const bookingId = str(req.body?.bookingId, 80);
    const b = ok<any>(await supabase.from('bookings').select('id, customer_id, vehicle_rego, service_ids').eq('id', bookingId).maybeSingle());
    if (!b || b.customer_id !== ownerId || (b.vehicle_rego && b.vehicle_rego !== c.rego)) throw new Refused(404, 'We couldn’t find that booking on this car.');
    if (!(b.service_ids || []).includes('diag_inspection')) throw new Refused(400, 'That booking isn’t a diagnostic inspection.');
    ok(await supabase.from('mbi_claims').update({ inspection_booking_id: b.id, status: 'inspection_booked', updated_at: new Date().toISOString() }).eq('id', c.id));
    await deps.mergeQuoteMeta(supabase, b.id, { mbiClaim: { id: c.id, number: claimNumber(Number(c.number)) } });
    res.json({ success: true });
  }));

  /**
   * The customer books the $99 inspection through the normal booking flow with the claim number in the
   * concern, so the booking is found by that number rather than by carrying state through a card payment.
   */
  async function linkInspection(supabase: any, claim: any): Promise<any> {
    if (claim.inspection_booking_id || ['approved', 'declined'].includes(claim.status)) return claim;
    const number = claimNumber(Number(claim.number));
    const found = await supabase.from('bookings').select('id, customer_id, email, service_ids')
      .eq('vehicle_rego', claim.rego).ilike('description', `%${number}%`).order('created_at', { ascending: false }).limit(5);
    if (found.error) return claim;
    const owner = (await supabase.from('profiles').select('email').eq('id', claim.owner_id).maybeSingle()).data;
    const mine = (found.data || []).find((b: any) => (b.service_ids || []).includes('diag_inspection') && (b.customer_id === claim.owner_id || (owner?.email && String(b.email || '').toLowerCase() === String(owner.email).toLowerCase())));
    if (!mine) return claim;
    await supabase.from('mbi_claims').update({ inspection_booking_id: mine.id, status: 'inspection_booked', updated_at: new Date().toISOString() }).eq('id', claim.id);
    await deps.mergeQuoteMeta(supabase, mine.id, { mbiClaim: { id: claim.id, number } });
    return { ...claim, inspection_booking_id: mine.id, status: 'inspection_booked' };
  }

  /** The service history shown to the underwriter, or to the customer to see what is on file. */
  async function evidenceFor(supabase: any, claim: any, policy: any, rates: Rates) {
    const [hist, jobs] = await Promise.all([
      supabase.from('vehicle_history').select('service_date, work_done, mileage, provider').eq('rego', claim.rego),
      supabase.from('bookings').select('completed_at, service_ids, mileage_out, description').eq('vehicle_rego', claim.rego).eq('status', 'completed'),
    ]);
    const records = [
      ...(ok<any[]>(hist) || []).map(h => ({ date: h.service_date, mileage: h.mileage, work: h.work_done, provider: h.provider })),
      ...(ok<any[]>(jobs) || []).filter((j: any) => (j.service_ids || []).some((id: string) => /^(oil|full|timing|transmission|brake|spark|coolant|diff)/.test(id)))
        .map((j: any) => ({ date: j.completed_at?.slice(0, 10), mileage: j.mileage_out, work: (j.service_ids || []).join(', '), provider: 'Torqued workshop' })),
    ];
    return serviceEvidence(records, { asOf: today(), since: policy.start_date || String(policy.created_at).slice(0, 10), months: rates.serviceMonths + rates.serviceGraceMonths, km: rates.serviceKm + rates.serviceGraceKm });
  }

  async function claimDetail(supabase: any, claim: any, policy: any, rates: Rates) {
    const booking = claim.inspection_booking_id ? ok<any>(await supabase.from('bookings').select('id, status, payment_status, total_price, quoted_price, quote_items, date, mechanic_id').eq('id', claim.inspection_booking_id).maybeSingle()) : null;
    const quoteTotal = booking ? deps.quoteTotalOf(booking) : 0;
    return {
      claim: claimOut(claim, policy), policy: policyOut(policy),
      inspection: claim.inspection_report || booking?.quote_items?.meta?.inspection || null,
      booking: booking ? { id: booking.id, status: booking.status, date: booking.date, quoteTotal, paid: booking.payment_status === 'confirmed' } : null,
      preview: booking && quoteTotal > 0 && claim.insurer_pays == null ? claimSplit(quoteTotal, policy.excess, rates.claimLimit[policy.tier as 1 | 2]) : null,
    };
  }

  app.get('/api/mbi/claims/:id', ...gate, route('mbi/claim-get', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req), { settings } = mbiOf(req);
    const found = ok<any>(await supabase.from('mbi_claims').select('*').eq('id', req.params.id).eq('owner_id', ownerId).maybeSingle());
    if (!found) throw new Refused(404, 'Claim not found.');
    const c = await linkInspection(supabase, found);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', c.policy_id).maybeSingle());
    res.json({ ...(await claimDetail(supabase, c, p, settings.rates)), evidence: await evidenceFor(supabase, c, p, settings.rates) });
  }));

  // ── Admin ──────────────────────────────────────────────────────────────────
  app.get('/api/admin/mbi', requireStaff, route('admin/mbi', async (_req, res) => {
    const supabase = db(), settings = await loadSettings(supabase);
    if (!settings.ready) return void res.json({ ready: false, settings, policies: [], claims: [] });
    const [pols, cls] = await Promise.all([
      supabase.from('mbi_policies').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('mbi_claims').select('*').order('created_at', { ascending: false }).limit(500),
    ]);
    const policies = ok<any[]>(pols), claims: any[] = [];
    for (const c of ok<any[]>(cls)) claims.push(await linkInspection(supabase, c));
    const ids = [...new Set([...policies.map(p => p.owner_id), ...claims.map(c => c.owner_id)])];
    const people = ids.length ? ok<any[]>(await supabase.from('profiles').select('id, name, email, phone').in('id', ids)) : [];
    const who = new Map(people.map((p: any) => [p.id, { name: p.name, email: p.email, phone: p.phone }]));
    const byId = new Map(policies.map(p => [p.id, p]));
    res.json({
      ready: true, settings: { enabled: settings.enabled, underwriter: settings.underwriter, rates: settings.rates, defaults: DEFAULT_RATES },
      policies: policies.map(p => ({ ...policyOut(p), customer: who.get(p.owner_id) || null, underwriterRef: p.underwriter_ref, paymentRef: p.payment_ref, notes: p.notes })),
      claims: claims.map(c => ({ ...claimOut(c, byId.get(c.policy_id)), customer: who.get(c.owner_id) || null, invoiceNo: c.insurer_invoice_no, insurerPaidAt: c.insurer_paid_at, mechanicPaidAt: c.mechanic_paid_at })),
      statuses: CLAIM_STATUSES,
    });
  }));

  app.post('/api/admin/mbi/settings', requireStaff, route('admin/mbi-settings', async (req, res) => {
    const supabase = db(), cur = await loadSettings(supabase);
    if (!cur.ready) throw new Refused(503, NOT_READY);
    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (req.body?.enabled !== undefined) patch.enabled = !!req.body.enabled;
    if (req.body?.underwriter) {
      const u = req.body.underwriter;
      patch.underwriter = {
        name: str(u.name, 80), email: str(u.email, 120), phone: str(u.phone, 40), address: str(u.address, 200),
        // for the Conditions of Cover
        legalName: str(u.legalName, 120), rating: str(u.rating, 120), administrator: str(u.administrator, 160),
        complaints: str(u.complaints, 200), disputeScheme: str(u.disputeScheme, 160), privacyUrl: str(u.privacyUrl, 200),
      };
    }
    if (req.body?.rates) patch.rates = mergeRates(req.body.rates);
    ok(await supabase.from('mbi_settings').update(patch).eq('id', 1));
    res.json({ success: true });
  }));

  app.post('/api/admin/mbi/policies/:id', requireStaff, route('admin/mbi-policy', async (req, res) => {
    const supabase = db(), settings = await loadSettings(supabase);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', req.params.id).maybeSingle());
    if (!p) throw new Refused(404, 'Policy not found.');
    const action = String(req.body?.action || ''), patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (action === 'activate') {
      const start = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body?.startDate)) ? String(req.body.startDate) : today();
      Object.assign(patch, { status: 'active', start_date: start, end_date: endDate(start, p.term_years), claimable_from: claimableFrom(start, settings.rates.waitingDays) });
    } else if (action === 'cancel') patch.status = 'cancelled';
    else if (action === 'expire') patch.status = 'expired';
    else if (action !== 'note') throw new Refused(400, 'Unknown action.');
    if (req.body?.underwriterRef !== undefined) patch.underwriter_ref = str(req.body.underwriterRef, 80) || null;
    if (req.body?.paymentRef !== undefined) patch.payment_ref = str(req.body.paymentRef, 80) || null;
    if (req.body?.notes !== undefined) patch.notes = str(req.body.notes, 1000) || null;
    ok(await supabase.from('mbi_policies').update(patch).eq('id', p.id));
    res.json({ success: true });
  }));

  app.get('/api/admin/mbi/claims/:id', requireStaff, route('admin/mbi-claim', async (req, res) => {
    const supabase = db(), settings = await loadSettings(supabase);
    const found = ok<any>(await supabase.from('mbi_claims').select('*').eq('id', req.params.id).maybeSingle());
    if (!found) throw new Refused(404, 'Claim not found.');
    const c = await linkInspection(supabase, found);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', c.policy_id).maybeSingle());
    res.json({ ...(await claimDetail(supabase, c, p, settings.rates)), evidence: await evidenceFor(supabase, c, p, settings.rates) });
  }));

  // Approve or decline. Approving sets the insurer's share on the repair quote, so the customer is only
  // asked for their share (the excess) when they book and pay.
  app.post('/api/admin/mbi/claims/:id/decision', requireStaff, route('admin/mbi-decision', async (req, res) => {
    const supabase = db(), settings = await loadSettings(supabase);
    const found = ok<any>(await supabase.from('mbi_claims').select('*').eq('id', req.params.id).maybeSingle());
    if (!found) throw new Refused(404, 'Claim not found.');
    const c = await linkInspection(supabase, found);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', c.policy_id).maybeSingle());
    const note = str(req.body?.note, 1000), by = str(req.body?.by, 80) || 'Torqued admin', now = new Date().toISOString();
    if (req.body?.decision === 'decline') {
      if (!note) throw new Refused(400, 'Give the customer a reason for declining.');
      ok(await supabase.from('mbi_claims').update({ status: 'declined', decision_note: note, decided_by: by, decided_at: now, updated_at: now, insurer_pays: 0 }).eq('id', c.id));
      return void res.json({ success: true });
    }
    if (req.body?.decision !== 'approve') throw new Refused(400, 'Approve or decline.');
    const booking = c.inspection_booking_id ? ok<any>(await supabase.from('bookings').select('*').eq('id', c.inspection_booking_id).maybeSingle()) : null;
    // Every claim starts with the diagnostic inspection: no findings recorded, nothing to decide on.
    if (!String((c.inspection_report || booking?.quote_items?.meta?.inspection)?.findings || '').trim()) throw new Refused(409, 'The workshop hasn’t recorded the inspection findings yet. A claim is decided after the inspection and the quote.');
    const total = Number(req.body?.repairTotal) > 0 ? Number(req.body.repairTotal) : booking ? deps.quoteTotalOf(booking) : 0;
    if (!(total > 0)) throw new Refused(400, 'There’s no quote yet. Wait for the workshop to write one, or enter the repair total.');
    const split = claimSplit(total, p.excess, settings.rates.claimLimit[p.tier as 1 | 2], req.body?.coveredAmount !== undefined && req.body.coveredAmount !== '' ? Number(req.body.coveredAmount) : null);
    const number = claimNumber(Number(c.number));
    ok(await supabase.from('mbi_claims').update({
      status: 'approved', repair_total: split.repairTotal, insurer_pays: split.insurerPays, customer_pays: split.customerPays, excess: split.excess,
      decision_note: note || null, decided_by: by, decided_at: now, updated_at: now, evidence: await evidenceFor(supabase, c, p, settings.rates),
    }).eq('id', c.id));
    if (booking) {
      // No accountId on purpose: this share is collected by Torqued, not recorded by the workshop.
      const billTo = {
        mbi: true, claimId: c.id, type: 'business', name: nameOf(settings), company: str(settings.underwriter?.name, 80), legalName: str(settings.underwriter?.name, 80),
        address: str(settings.underwriter?.address, 200), email: str(settings.underwriter?.email, 120), phone: str(settings.underwriter?.phone, 40),
        amount: split.insurerPays, reference: number, terms: 'claim', termsLabel: 'Insurer pays its share through the claim',
      };
      await deps.mergeQuoteMeta(supabase, booking.id, { billTo, mbiClaim: { id: c.id, number } });
    }
    res.json({ success: true, split });
  }));

  // Follow the money: insurer invoiced → insurer paid Torqued → Torqued paid the workshop.
  app.post('/api/admin/mbi/claims/:id/status', requireStaff, route('admin/mbi-status', async (req, res) => {
    const supabase = db(), status = String(req.body?.status || '');
    if (!(CLAIM_STATUSES as readonly string[]).includes(status)) throw new Refused(400, 'Unknown status.');
    const c = ok<any>(await supabase.from('mbi_claims').select('*').eq('id', req.params.id).maybeSingle());
    if (!c) throw new Refused(404, 'Claim not found.');
    const now = new Date().toISOString(), patch: Record<string, any> = { status, updated_at: now };
    if (status === 'insurer_invoiced') { patch.insurer_invoiced_at = now; patch.insurer_invoice_no = c.insurer_invoice_no || `INV-${claimNumber(Number(c.number))}`; }
    if (status === 'insurer_paid') patch.insurer_paid_at = now;
    if (status === 'mechanic_paid') patch.mechanic_paid_at = now;
    ok(await supabase.from('mbi_claims').update(patch).eq('id', c.id));
    res.json({ success: true });
  }));

  // ── Conditions of Cover (the policy wording and certificate), as a PDF ─────
  async function cocPdf(supabase: any, policy: any | null) {
    const settings = await loadSettings(supabase);
    let cp: CocPolicy | null = null;
    if (policy) {
      const holder = ok<any>(await supabase.from('profiles').select('name, email, address').eq('id', policy.owner_id).maybeSingle());
      cp = {
        number: policyNumber(Number(policy.number)), holderName: holder?.name || holder?.email || 'Policyholder', holderEmail: holder?.email, holderAddress: holder?.address,
        car: [policy.year, policy.make, policy.model].filter(Boolean).join(' '), rego: policy.rego, odometer: policy.odometer,
        tier: policy.tier, hybrid: !!policy.hybrid, excess: policy.excess, term: policy.term_years, plan: policy.pay_plan, premium: Number(policy.premium),
        start: policy.start_date, end: policy.end_date, claimableFrom: policy.claimable_from,
      };
    }
    // Until an insurer is signed up and the wording approved, it is a sample, not an offer.
    const sample = !settings.enabled || !settings.underwriter?.legalName;
    return renderCoc(conditionsOfCover({ rates: settings.rates, underwriter: settings.underwriter, policy: cp, sample }), { logo: await deps.torquedLogo() });
  }
  const sendPdf = (res: express.Response, pdf: Buffer, name: string) => {
    res.setHeader('Content-Type', 'application/pdf'); res.setHeader('Content-Disposition', `inline; filename="${name}"`); res.send(pdf);
  };
  app.get('/api/mbi/policies/:id/coc.pdf', ...gate, route('mbi/coc', async (req, res) => {
    const supabase = db(), { ownerId } = deps.customerOf(req);
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', req.params.id).eq('owner_id', ownerId).maybeSingle());
    if (!p) throw new Refused(404, 'Policy not found.');
    sendPdf(res, await cocPdf(supabase, p), `Torqued-Conditions-of-Cover-${policyNumber(Number(p.number))}.pdf`);
  }));
  app.get('/api/admin/mbi/policies/:id/coc.pdf', requireStaff, route('admin/mbi-coc', async (req, res) => {
    const supabase = db();
    const p = ok<any>(await supabase.from('mbi_policies').select('*').eq('id', req.params.id).maybeSingle());
    if (!p) throw new Refused(404, 'Policy not found.');
    sendPdf(res, await cocPdf(supabase, p), `Torqued-Conditions-of-Cover-${policyNumber(Number(p.number))}.pdf`);
  }));
  app.get('/api/admin/mbi/coc-sample.pdf', requireStaff, route('admin/mbi-coc-sample', async (_req, res) => {
    sendPdf(res, await cocPdf(db(), null), 'Torqued-Conditions-of-Cover-sample.pdf');
  }));

  // The invoice to the insurer for its share of the repair.
  app.get('/api/admin/mbi/claims/:id/invoice.pdf', requireStaff, route('admin/mbi-invoice', async (req, res) => {
    const supabase = db();
    const c = ok<any>(await supabase.from('mbi_claims').select('*').eq('id', req.params.id).maybeSingle());
    if (!c?.inspection_booking_id) throw new Refused(404, 'No repair booking on this claim yet.');
    const row = ok<any>(await supabase.from('bookings').select('*').eq('id', c.inspection_booking_id).maybeSingle());
    const saved = row?.quote_items?.meta?.billTo;
    if (!row || !saved?.mbi) throw new Refused(409, 'Approve the claim first.');
    // The insurer's details as they are now, so an invoice made after they were filled in names them.
    const u = (await loadSettings(supabase)).underwriter || {};
    const billTo = { ...saved, ...(u.name ? { name: str(u.name, 80), company: str(u.name, 80), legalName: str(u.name, 80) } : {}), ...(u.address ? { address: str(u.address, 200) } : {}), ...(u.email ? { email: str(u.email, 120) } : {}) };
    const pdf = await deps.buildBookingPdf(supabase, row, { invoice: true, billTo, invoiceNo: c.insurer_invoice_no || `INV-${claimNumber(Number(c.number))}` });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${c.insurer_invoice_no || claimNumber(Number(c.number))}.pdf"`);
    res.send(pdf);
  }));
}
