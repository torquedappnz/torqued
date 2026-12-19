// The booking widget: public page, public config and booking, and the workshop's settings.
// Public routes hand out branding, services and free times only — never anything about customers.
import type express from 'express';
import crypto from 'crypto';
import { bookingPage } from './widgetPage.js';
import { Refused, esc, must, route, type MailDeps } from './shared.js';
import { cleanDomain, slugify, textOn, validColour, validSlug, type WidgetSettings } from '../lib/widget.js';
import { widgetSubheadline } from '../lib/payments.js';
import { nzHoliday } from '../lib/nzHolidays.js';
import * as n from '../lib/migration/normalise.js';

const NOT_READY = 'The booking widget isn’t switched on yet (database migration 088).';
const DAYS_AHEAD = 28;

const nzNow = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};
/** A wall-clock time in New Zealand as an instant (handles daylight saving). */
export function nzInstant(date: string, time: string): string {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const shown = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  };
  let t = guess - (shown(guess) - guess);
  t -= shown(t) - guess;
  return new Date(t).toISOString();
}

export function availableDays(today: string, hours: { day_of_week: number; start_time: string; end_time: string }[], closed: { start_date: string; end_date: string }[]) {
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const out: { date: string; label: string; times: string[] }[] = [];
  for (let i = 1; i <= DAYS_AHEAD && out.length < 12; i++) {
    const d = new Date(Date.parse(`${today}T00:00:00Z`) + i * 864e5);
    const date = d.toISOString().slice(0, 10);
    if (nzHoliday(date) || closed.some(c => date >= c.start_date && date <= c.end_date)) continue;
    const mondayZero = (d.getUTCDay() + 6) % 7;
    const slot = hours.length ? hours.find(h => Number(h.day_of_week) === mondayZero) : mondayZero < 5 ? { start_time: '08:00', end_time: '17:00' } : undefined;
    if (!slot) continue;
    const times: string[] = [];
    for (let m = minutes(slot.start_time); m <= minutes(slot.end_time) - 60; m += 30) times.push(hhmm(m));
    if (times.length) out.push({ date, label: d.toLocaleDateString('en-NZ', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }), times });
  }
  return out;
}

export function widgetRoutes(app: express.Express, { getSupabaseAdmin, sendEmail }: MailDeps) {
  const db = () => { const s = getSupabaseAdmin(); if (!s) throw new Refused(503, 'Database not configured'); return s; };
  const settingsBySlug = async (slug: string) => validSlug(slug)
    ? must<any>(await db().from('booking_widget_settings').select('*').eq('slug', slug).maybeSingle(), NOT_READY) : null;
  const workshopOf = async (id: string) => must<any>(await db().from('profiles').select('*').eq('id', id).maybeSingle());
  const tierAllows = (w: any) => !!w?.subscription_active && w.subscription_tier !== 'starter';   // null tier = before tiers, treated as Pro
  const live = async (slug: string) => {
    const s = await settingsBySlug(slug);
    if (!s?.enabled) throw new Refused(404, 'Online booking isn’t available for this workshop.');
    const w = await workshopOf(s.workshop_id);
    if (!tierAllows(w)) throw new Refused(404, 'Online booking isn’t available for this workshop.');
    return { s: s as WidgetSettings & { workshop_id: string }, w };
  };
  const servicesFor = async (s: WidgetSettings & { workshop_id: string }) => {
    const all = must<any[]>(await db().from('workshop_job_types').select('id, name, description, price_cents, duration_minutes').eq('workshop_id', s.workshop_id).eq('online', true).order('name'));
    return s.services_shown?.length ? all.filter(t => s.services_shown!.includes(t.id)) : all;
  };
  const daysFor = async (workshop: string) => {
    const [hours, closed] = await Promise.all([
      db().from('mechanic_availability').select('day_of_week, start_time, end_time').eq('mechanic_id', workshop),
      db().from('mechanic_closed_periods').select('start_date, end_date').eq('mechanic_id', workshop),
    ]);
    return availableDays(nzNow(), must<any[]>(hours), must<any[]>(closed));
  };

  // ── The page ──
  app.get('/book/:slug', route('widget page', async (req, res) => {
    const slug = String(req.params.slug).toLowerCase();
    if (!validSlug(slug)) throw new Refused(404, 'Not found');
    const preview = req.query.preview === '1';
    let ancestors = '*';
    if (preview) ancestors = '\'self\'';   // the settings screen; it sends the page what to show
    else {
      const s = await settingsBySlug(slug).catch(() => null);
      if (s?.allowed_domains?.length) ancestors = ['\'self\'', ...s.allowed_domains.map(cleanDomain).filter(Boolean)].join(' ');
    }
    const nonce = crypto.randomBytes(16).toString('base64');
    const turnstile = !!process.env.TURNSTILE_SITE_KEY;
    const cf = turnstile ? ' https://challenges.cloudflare.com' : '';
    res.set({
      'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; style-src-attr 'unsafe-inline'; script-src 'nonce-${nonce}'${cf}; connect-src 'self'; img-src https: data:; frame-src${cf || ' \'none\''}; base-uri 'none'; form-action 'none'; frame-ancestors ${ancestors}`,
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.type('html').send(bookingPage(slug, nonce, turnstile));
  }));

  app.get('/api/widget/:slug', route('widget config', async (req, res) => {
    const { s } = await live(String(req.params.slug).toLowerCase());
    const [services, days] = await Promise.all([servicesFor(s), daysFor(s.workshop_id)]);
    res.json({
      name: s.display_name, logo: s.logo_url, primary: s.primary_colour, primaryText: textOn(s.primary_colour), accent: s.accent_colour,
      font: s.font_choice, corners: s.corner_style, showPrices: s.show_prices, badge: true,
      headline: s.headline || `Book with ${s.display_name} online`,
      subheadline: widgetSubheadline(s.subheadline, [], s.show_prices && services.some(x => x.price_cents != null)),
      services: services.map(x => ({ id: x.id, name: x.name, description: x.description, priceCents: s.show_prices ? x.price_cents : null })),
      days, turnstileKey: process.env.TURNSTILE_SITE_KEY || null,
    });
  }));

  const recent = new Map<string, number[]>();   // per server instance; the database limits below hold across them
  const tooMany = (key: string, max: number) => {
    const hour = Date.now() - 3600_000;
    const list = (recent.get(key) || []).filter(t => t > hour);
    list.push(Date.now()); recent.set(key, list);
    if (recent.size > 5000) recent.clear();
    return list.length > max;
  };

  app.post('/api/widget/:slug/book', route('widget book', async (req, res) => {
    const { s, w } = await live(String(req.params.slug).toLowerCase());
    const b = req.body || {};
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (tooMany(`ip:${ip}`, 10)) throw new Refused(429, 'Too many bookings from here. Please contact the workshop.');
    if (b.website) return res.json({ success: true, message: 'Thanks.' });   // a field people can't see
    if (process.env.TURNSTILE_SECRET_KEY) {
      const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST',
        body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: String(b.turnstile || ''), remoteip: ip }) }).then(r => r.json() as Promise<any>);
      if (!check.success) throw new Refused(400, 'Please complete the “I’m human” check.');
    }
    const rego = n.rego(b.rego), name = n.clean(b.name, 80), phone = n.phone(b.phone);
    const email = b.email ? n.email(b.email) : null;
    if (!rego || !n.validNzRego(rego)) throw new Refused(400, 'Enter your number plate.');
    if (!name || !phone) throw new Refused(400, 'Enter your name and a mobile number.');
    if (b.email && !email) throw new Refused(400, 'That email doesn’t look right.');
    const make = n.clean(b.make, 40), model = n.clean(b.model, 40), year = n.whole(b.year, 2100);
    if (!make || !model) throw new Refused(400, 'Enter your car’s make and model.');
    const offered = await servicesFor(s);
    const picked = offered.filter(x => Array.isArray(b.services) && b.services.includes(x.id));
    const notes = n.clean(b.notes, 600);
    if (offered.length ? !picked.length : !notes) throw new Refused(400, offered.length ? 'Choose at least one service.' : 'Tell us what you need.');
    const day = (await daysFor(s.workshop_id)).find(d => d.date === b.date);
    if (!day?.times.includes(b.time)) return res.status(409).json({ error: 'That time is no longer available. Please choose another.', gone: true });

    // Limits that survive restarts: two a day per car, 30 an hour per workshop from the widget.
    const since = new Date(Date.now() - 864e5).toISOString();
    const lately = must<any[]>(await db().from('bookings').select('vehicle_rego, created_at, quote_items').eq('mechanic_id', s.workshop_id).gt('created_at', since))
      .filter(x => x.quote_items?.meta?.channel === 'website');
    if (lately.filter(x => x.vehicle_rego === rego).length >= 2) throw new Refused(429, 'This car has already been booked online today. Please contact the workshop.');
    if (lately.filter(x => Date.parse(x.created_at) > Date.now() - 3600_000).length >= 30) throw new Refused(429, 'Online booking is busy. Please contact the workshop.');

    // Add the car if Torqued has never seen it; never change one that exists.
    must(await db().from('vehicles').upsert({ rego, make, model, ...(year && year > 1900 ? { year } : {}) }, { onConflict: 'rego', ignoreDuplicates: true }));
    const priced = picked.length > 0 && picked.every(x => x.price_cents != null);
    const total = priced ? picked.reduce((t, x) => t + Number(x.price_cents), 0) / 100 : 0;
    const id = 'W' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase();
    const reference = b.business ? n.clean(b.reference, 60) : null;
    const work = picked.map(x => x.name).join(', ');
    must(await db().from('bookings').insert({
      id, mechanic_id: s.workshop_id, vehicle_rego: rego, customer_name: name, customer_phone: phone, email,
      service_ids: [], status: 'accepted', payment_status: 'pending', is_cold_quote: true,
      date: nzInstant(b.date, b.time), total_price: total,
      description: [work, reference && `Ref: ${reference}`, notes].filter(Boolean).join(' — '),
      quote_items: { meta: { channel: 'website', createdAt: new Date().toISOString(), scheduledAt: new Date().toISOString(), bookedBy: 'customer',
        paymentTerms: { require: 'on_collection', depositAmount: 0 }, widget: { services: picked.map(x => ({ id: x.id, name: x.name, priceCents: x.price_cents })), business: !!b.business, reference } } },
    }));

    const when = `${day.label} at ${b.time}`;
    const lines = [`<strong>${esc(rego)}</strong> · ${esc(when)}`, esc(work || notes), priced && s.show_prices ? `Price: $${total.toFixed(2)} incl. GST, payable at the workshop.` : 'Payment is at the workshop.'];
    const mail = (to: string, subject: string, title: string, paragraphs: string[]) => sendEmail(to, subject, title, paragraphs).catch(e => console.warn('[widget email]', e.message));
    // Anyone can type any email address here, so this message carries nothing the visitor wrote.
    if (email) await mail(email, `Your booking with ${s.display_name}`, 'You’re booked in', [`Your booking with ${esc(s.display_name)} is in.`, lines[0], esc(work || 'The workshop has your request.'), lines[2], 'Need to change it, or didn’t book this? Contact the workshop directly.']);
    if (w.email) await mail(w.email, `New website booking: ${rego}, ${when}`, 'New booking from your website', [`${esc(name)} · ${esc(phone)}${email ? ` · ${esc(email)}` : ''}${reference ? ` · Ref ${esc(reference)}` : ''}`, ...lines, 'It’s in your Torqued diary.']);
    res.json({ success: true, reference: id, message: `${when} at ${s.display_name}.${email ? ' A confirmation is on its way to your email.' : ''}` });
  }));

  // ── The workshop's settings (behind the /api/mechanic guard) ──
  const workshopId = (req: express.Request) => { const id = (req as any).mechanicId; if (!id) throw new Refused(401, 'Please sign in to continue.'); return String(id); };
  const jobTypes = async (workshop: string) => must<any[]>(await db().from('workshop_job_types').select('id, name, description, price_cents, duration_minutes, online').eq('workshop_id', workshop).order('name'), NOT_READY);

  app.get('/api/mechanic/widget', route('widget settings', async (req, res) => {
    const id = workshopId(req);
    const [saved, types, w] = await Promise.all([
      db().from('booking_widget_settings').select('*').eq('workshop_id', id).maybeSingle(), jobTypes(id), workshopOf(id)]);
    const current = must<any>(saved, NOT_READY) || {
      slug: slugify(w?.name || 'workshop') || 'workshop', display_name: w?.name || 'Your workshop', logo_url: w?.profile_photo_url || null,
      primary_colour: '#d61500', accent_colour: '#150402', font_choice: 'system', corner_style: 'rounded', headline: null, subheadline: null,
      services_shown: null, show_prices: true, require_deposit: false, deposit_amount_cents: null, allowed_domains: [], enabled: false,
    };
    res.json({ settings: current, saved: !!saved.data, jobTypes: types, allowed: tierAllows(w), tier: w?.subscription_tier ?? null });
  }));

  app.post('/api/mechanic/widget', route('widget settings', async (req, res) => {
    const id = workshopId(req);
    const b = req.body?.settings || {};
    const w = await workshopOf(id);
    const slug = slugify(String(b.slug || ''));
    const name = n.clean(b.display_name, 80);
    if (!validSlug(slug)) throw new Refused(400, 'The web address needs at least 3 letters or numbers.');
    if (!name) throw new Refused(400, 'Enter the name customers know you by.');
    if (!validColour(b.primary_colour) || !validColour(b.accent_colour)) throw new Refused(400, 'Colours look like #1a2b3c.');
    if (b.logo_url && !/^https:\/\/\S+$/.test(b.logo_url)) throw new Refused(400, 'The logo must be an https:// link to an image.');
    const domains = (Array.isArray(b.allowed_domains) ? b.allowed_domains : []).filter((d: any) => String(d).trim());
    const cleaned = domains.map((d: any) => cleanDomain(String(d)));
    if (cleaned.includes(null)) throw new Refused(400, `“${domains[cleaned.indexOf(null)]}” isn’t a website address like rdeuropean.co.nz.`);
    if (b.enabled && !tierAllows(w)) throw new Refused(403, 'Online booking is on the Pro and Max plans.');
    const taken = must<any>(await db().from('booking_widget_settings').select('workshop_id').eq('slug', slug).maybeSingle(), NOT_READY);
    if (taken && taken.workshop_id !== id) throw new Refused(409, 'That web address is taken. Try another.');
    const own = new Set((await jobTypes(id)).map(t => t.id));
    const shown = Array.isArray(b.services_shown) ? b.services_shown.filter((x: any) => own.has(x)) : null;
    const row = {
      workshop_id: id, slug, display_name: name, logo_url: b.logo_url || null, primary_colour: b.primary_colour, accent_colour: b.accent_colour,
      font_choice: ['system', 'serif', 'rounded'].includes(b.font_choice) ? b.font_choice : 'system',
      corner_style: ['square', 'rounded', 'pill'].includes(b.corner_style) ? b.corner_style : 'rounded',
      headline: n.clean(b.headline, 90), subheadline: n.clean(b.subheadline, 140), services_shown: shown?.length ? shown : null,
      show_prices: !!b.show_prices, require_deposit: false, deposit_amount_cents: null,   // deposits need Stripe Connect
      allowed_domains: [...new Set(cleaned)], enabled: !!b.enabled, updated_at: new Date().toISOString(),
    };
    must(await db().from('booking_widget_settings').upsert(row, { onConflict: 'workshop_id' }), NOT_READY);
    res.json({ settings: row });
  }));

  app.post('/api/mechanic/widget/job-type', route('widget settings', async (req, res) => {
    const id = workshopId(req);
    const b = req.body || {};
    if (b.delete) must(await db().from('workshop_job_types').delete().eq('workshop_id', id).eq('id', String(b.id)), NOT_READY);
    else {
      const patch: Record<string, any> = {};
      if (b.name !== undefined) { patch.name = n.clean(b.name, 160); if (!patch.name) throw new Refused(400, 'Name the service.'); }
      if (b.price !== undefined) patch.price_cents = b.price === '' || b.price === null ? null : n.cents(b.price);
      if (patch.price_cents < 0) throw new Refused(400, 'A price can’t be negative.');
      if (typeof b.online === 'boolean') patch.online = b.online;
      if (b.id) must(await db().from('workshop_job_types').update(patch).eq('workshop_id', id).eq('id', String(b.id)), NOT_READY);
      else { if (!patch.name) throw new Refused(400, 'Name the service.'); must(await db().from('workshop_job_types').insert({ ...patch, workshop_id: id }), NOT_READY); }
    }
    res.json({ jobTypes: await jobTypes(id) });
  }));
}
