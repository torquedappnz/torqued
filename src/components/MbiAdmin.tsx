// Admin back-office: Insurance. The on/off switch, the underwriter and rate card, every policy and claim,
// the claim decision, and the insurer's invoice.
import React, { useEffect, useState } from 'react';
import { Button } from './Button';
import { cn } from '../utils';
import { claimSplit, DEFAULT_RATES, type Rates } from '../lib/mbi';
import { money, openPdf } from '../lib/mbiClient';

const inp = 'bg-background border border-border rounded-xl px-3 h-10 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red w-full';
const box = 'bg-card border border-border rounded-2xl p-5 space-y-3';
const lab = 'text-[10px] font-black uppercase tracking-widest text-muted';

export const MbiAdmin: React.FC<{ adminKey: string }> = ({ adminKey }) => {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const call = async (url: string, body?: any) => {
    const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': adminKey }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
  };
  const load = async () => { try { setD(await call('/api/admin/mbi')); setErr(null); } catch (e: any) { setErr(e.message); } };
  useEffect(() => { load(); }, []);
  const act = async (fn: () => Promise<any>, done: string) => { setMsg(null); try { await fn(); setMsg(done); await load(); } catch (e: any) { setMsg(`✗ ${e.message}`); } };

  if (err) return <div className={box}><p className="text-sm text-torqued-red font-bold">{err}</p></div>;
  if (!d) return <p className="text-sm text-muted">Loading…</p>;
  if (!d.ready) return <div className={box}><p className="font-bold">Insurance isn’t set up yet</p><p className="text-sm text-muted">Run database migration 091 (supabase/migrations/091_mechanical_breakdown_insurance.sql) in the Supabase SQL editor first.</p></div>;

  const live = d.settings.enabled;
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Insurance (MBI)</h2>
        <div className="flex gap-4 text-xs font-bold text-torqued-red">
          <button className="underline" onClick={async () => { const e = await openPdf('/api/admin/mbi/coc-sample.pdf', u => fetch(u, { headers: { 'X-Admin-Key': adminKey } })); if (e) setMsg(`✗ ${e}`); }}>Policy wording (PDF)</button>
          <a href="/insurance" target="_blank" rel="noreferrer" className="underline">Open the customer page</a>
        </div>
      </div>
      {msg && <p className={cn('text-sm font-bold', msg.startsWith('✗') ? 'text-torqued-red' : 'text-emerald-600')}>{msg}</p>}

      <div className={cn(box, live ? 'border-emerald-500/40' : 'border-amber-500/40')}>
        <p className="font-black">{live ? 'Live: customers can see and buy cover' : 'Hidden: only a signed-in admin can see torqued.site/insurance'}</p>
        <p className="text-sm text-muted">{live ? 'New policies wait for payment, and claims are open to anyone with an active policy.' : 'Policies made now are test policies and no money is taken. Switch it on once an insurer has signed up and the rate card below is theirs.'}</p>
        <Button size="sm" variant="outline" onClick={() => {
          if (!live && !window.confirm('Switch insurance on for all customers? Check the underwriter details and the rate card first.')) return;
          act(() => call('/api/admin/mbi/settings', { enabled: !live }), live ? 'Insurance is hidden again.' : 'Insurance is live.');
        }}>{live ? 'Hide it again' : 'Switch it on'}</Button>
      </div>

      <Settings d={d} onSave={(u, r) => act(() => call('/api/admin/mbi/settings', { underwriter: u, rates: r }), 'Saved.')} />

      <div className={box}>
        <p className="font-black uppercase tracking-wide text-sm">Policies ({d.policies.length})</p>
        {!d.policies.length ? <p className="text-sm text-muted">None yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-xs">
            <thead><tr className="text-left text-muted">{['Policy', 'Customer', 'Car', 'Cover', 'Premium', 'Status', ''].map(h => <th key={h} className="py-2 pr-3 font-black uppercase tracking-widest text-[10px]">{h}</th>)}</tr></thead>
            <tbody>{d.policies.map((p: any) => (
              <tr key={p.id} className="border-t border-border align-top">
                <td className="py-2 pr-3 font-bold">{p.number}{p.test && <span className="ml-1 text-amber-600">test</span>}</td>
                <td className="py-2 pr-3">{p.customer?.name || '—'}<br /><span className="text-muted">{p.customer?.email}</span></td>
                <td className="py-2 pr-3">{p.car}<br /><span className="text-muted">{p.rego}</span></td>
                <td className="py-2 pr-3">Tier {p.tier}{p.hybrid ? ' · hybrid' : ''}<br /><span className="text-muted">{money(p.excess)} excess · {p.term} yr · {p.plan}</span></td>
                <td className="py-2 pr-3">{money(p.premium)}</td>
                <td className="py-2 pr-3">{p.status.replace(/_/g, ' ')}{p.start && <><br /><span className="text-muted">{p.start} → {p.end}</span></>}</td>
                <td className="py-2 space-x-2 whitespace-nowrap">
                  <button className="font-bold text-torqued-red" onClick={async () => { const e = await openPdf(`/api/admin/mbi/policies/${p.id}/coc.pdf`, u => fetch(u, { headers: { 'X-Admin-Key': adminKey } })); if (e) setMsg(`✗ ${e}`); }}>CoC</button>
                  {['pending_underwriter', 'awaiting_payment'].includes(p.status) && <button className="font-bold text-emerald-600" onClick={() => { const ref = window.prompt('Payment reference (optional)') ?? ''; act(() => call(`/api/admin/mbi/policies/${p.id}`, { action: 'activate', paymentRef: ref }), `${p.number} is active.`); }}>Activate</button>}
                  {p.status === 'active' && <button className="font-bold text-muted" onClick={() => act(() => call(`/api/admin/mbi/policies/${p.id}`, { action: 'expire' }), 'Marked expired.')}>Expire</button>}
                  {!['cancelled', 'expired'].includes(p.status) && <button className="font-bold text-torqued-red" onClick={() => window.confirm(`Cancel ${p.number}?`) && act(() => call(`/api/admin/mbi/policies/${p.id}`, { action: 'cancel' }), 'Cancelled.')}>Cancel</button>}
                </td>
              </tr>))}</tbody>
          </table></div>
        )}
      </div>

      <div className={box}>
        <p className="font-black uppercase tracking-wide text-sm">Claims ({d.claims.length})</p>
        {!d.claims.length ? <p className="text-sm text-muted">None yet.</p> : d.claims.map((c: any) => (
          <div key={c.id} className="border-t border-border pt-3">
            <button onClick={() => setOpen(open === c.id ? null : c.id)} className="w-full flex flex-wrap items-center justify-between gap-2 text-left">
              <span><span className="font-bold text-sm">{c.number}</span> <span className="text-muted text-xs">· {c.policyNumber} · {c.rego} · {c.customer?.name || c.customer?.email}</span><span className="block text-xs text-muted line-clamp-1">{c.description}</span></span>
              <span className="text-xs font-black uppercase tracking-wider text-torqued-red">{c.statusLabel}</span>
            </button>
            {open === c.id && <ClaimPanel id={c.id} call={call} adminKey={adminKey} onChanged={load} act={act} rates={d.settings.rates} />}
          </div>
        ))}
      </div>
    </div>
  );
};

const FIELDS: { k: keyof Rates | string; label: string; pct?: boolean; get: (r: Rates) => number; set: (r: any, v: number) => void }[] = [
  { k: 't1', label: 'Tier 1 price per year ($)', get: r => r.perYear[1], set: (r, v) => { r.perYear[1] = v; } },
  { k: 't2', label: 'Tier 2 price per year ($)', get: r => r.perYear[2], set: (r, v) => { r.perYear[2] = v; } },
  { k: 'ex500', label: '$500 excess discount (%)', pct: true, get: r => r.excessDiscount[500], set: (r, v) => { r.excessDiscount[500] = v; } },
  { k: 'term2', label: '2-year discount (%)', pct: true, get: r => r.termDiscount[2], set: (r, v) => { r.termDiscount[2] = v; } },
  { k: 'term3', label: '3-year discount (%)', pct: true, get: r => r.termDiscount[3], set: (r, v) => { r.termDiscount[3] = v; } },
  { k: 'hybridLoading', label: 'Hybrid loading (%)', pct: true, get: r => r.hybridLoading, set: (r, v) => { r.hybridLoading = v; } },
  { k: 'monthlyLoading', label: 'Monthly payment loading (%)', pct: true, get: r => r.monthlyLoading, set: (r, v) => { r.monthlyLoading = v; } },
  { k: 'claim1', label: 'Everyday: most paid per claim ($)', get: r => r.claimLimit[1], set: (r, v) => { r.claimLimit[1] = v; } },
  { k: 'claim2', label: 'European & Turbo: most per claim ($)', get: r => r.claimLimit[2], set: (r, v) => { r.claimLimit[2] = v; } },
  { k: 'termLimit', label: 'Most paid over the term ($, 0 = not set)', get: r => r.termLimit, set: (r, v) => { r.termLimit = v; } },
  { k: 'age1', label: 'Everyday: oldest car (years)', get: r => r.maxAge[1], set: (r, v) => { r.maxAge[1] = v; } },
  { k: 'age2', label: 'European & Turbo: oldest car (years)', get: r => r.maxAge[2], set: (r, v) => { r.maxAge[2] = v; } },
  { k: 'km1', label: 'Everyday: highest odometer (km)', get: r => r.maxOdometer[1], set: (r, v) => { r.maxOdometer[1] = v; } },
  { k: 'km2', label: 'European & Turbo: highest odometer (km)', get: r => r.maxOdometer[2], set: (r, v) => { r.maxOdometer[2] = v; } },
  { k: 'waitingDays', label: 'Waiting period (days)', get: r => r.waitingDays, set: (r, v) => { r.waitingDays = v; } },
  { k: 'waitingKm', label: '…and (km driven), whichever is later', get: r => r.waitingKm, set: (r, v) => { r.waitingKm = v; } },
  { k: 'serviceMonths', label: 'Service at least every (months)', get: r => r.serviceMonths, set: (r, v) => { r.serviceMonths = v; } },
  { k: 'serviceKm', label: '…or every (km)', get: r => r.serviceKm, set: (r, v) => { r.serviceKm = v; } },
  { k: 'graceMonths', label: 'Service grace (months)', get: r => r.serviceGraceMonths, set: (r, v) => { r.serviceGraceMonths = v; } },
  { k: 'graceKm', label: 'Service grace (km)', get: r => r.serviceGraceKm, set: (r, v) => { r.serviceGraceKm = v; } },
];

const Settings: React.FC<{ d: any; onSave: (u: any, r: Rates) => void }> = ({ d, onSave }) => {
  const [u, setU] = useState({ name: '', email: '', phone: '', address: '', ...(d.settings.underwriter || {}) });
  const [r, setR] = useState<Rates>(() => JSON.parse(JSON.stringify(d.settings.rates)));
  const show = (f: typeof FIELDS[number]) => { const v = f.get(r); return String(f.pct ? Math.round(v * 1000) / 10 : v); };
  const edit = (f: typeof FIELDS[number], raw: string) => { const next = JSON.parse(JSON.stringify(r)); const n = Number(raw); f.set(next, Number.isFinite(n) ? (f.pct ? n / 100 : n) : 0); setR(next); };
  const placeholder = JSON.stringify(r) === JSON.stringify(DEFAULT_RATES);
  return (
    <div className={box}>
      <p className="font-black uppercase tracking-wide text-sm">Underwriter and rate card</p>
      {placeholder && <p className="text-xs text-amber-600 font-bold">These are placeholder prices. Replace them with the insurer’s terms before switching insurance on.</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        {([['name', 'Insurer name'], ['email', 'Claims email'], ['phone', 'Phone'], ['address', 'Address (printed on the insurer’s invoice)'], ['legalName', 'Insurer legal name (Conditions of Cover)'], ['rating', 'Financial strength rating and agency'], ['administrator', 'Torqued legal entity name and NZBN'], ['complaints', 'Complaints email and phone'], ['disputeScheme', 'Approved dispute resolution scheme'], ['privacyUrl', 'Privacy policy link']] as const).map(([k, label]) => (
          <div key={k}><p className={lab}>{label}</p><input className={inp} value={(u as any)[k] || ''} onChange={e => setU({ ...u, [k]: e.target.value })} /></div>
        ))}
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {FIELDS.map(f => <div key={String(f.k)}><p className={lab}>{f.label}</p><input className={inp} inputMode="decimal" value={show(f)} onChange={e => edit(f, e.target.value)} /></div>)}
      </div>
      <Button size="sm" onClick={() => onSave(u, r)} className="bg-torqued-red text-white">Save</Button>
    </div>
  );
};

const ClaimPanel: React.FC<{ id: string; call: (u: string, b?: any) => Promise<any>; adminKey: string; onChanged: () => void; act: (fn: () => Promise<any>, done: string) => Promise<void>; rates: Rates }> = ({ id, call, adminKey, onChanged, act, rates }) => {
  const [d, setD] = useState<any>(null);
  const [total, setTotal] = useState(''); const [covered, setCovered] = useState(''); const [note, setNote] = useState('');
  const reload = () => call(`/api/admin/mbi/claims/${id}`).then(setD).catch(() => setD({ error: true }));
  useEffect(() => { reload(); }, [id]);
  if (!d) return <p className="text-xs text-muted pt-2">Loading…</p>;
  if (d.error) return <p className="text-xs text-torqued-red pt-2">Could not load this claim.</p>;
  const c = d.claim, ev = d.evidence, quote = d.booking?.quoteTotal || 0;
  const repair = Number(total) > 0 ? Number(total) : quote;
  const split = repair > 0 ? claimSplit(repair, d.policy.excess, rates.claimLimit[d.policy.tier as 1 | 2], covered !== '' ? Number(covered) : null) : null;
  const done = async (fn: () => Promise<any>, m: string) => { await act(fn, m); await reload(); onChanged(); };
  const settled = ['approved', 'declined'].includes(c.status) || ['repair_booked', 'completed', 'insurer_invoiced', 'insurer_paid', 'mechanic_paid', 'closed'].includes(c.status);
  const pdf = async () => {
    const r = await fetch(`/api/admin/mbi/claims/${id}/invoice.pdf`, { headers: { 'X-Admin-Key': adminKey } });
    if (!r.ok) { window.alert((await r.json().catch(() => ({}))).error || 'Could not make the invoice.'); return; }
    window.open(URL.createObjectURL(await r.blob()), '_blank');
  };
  return (
    <div className="pt-3 space-y-4 text-sm">
      <p className="text-muted">{c.description}</p>
      <div className="grid sm:grid-cols-3 gap-3 text-xs">
        <div><p className={lab}>Policy</p><p className="font-bold">{d.policy.number} · {d.policy.car}</p><p className="text-muted">Tier {d.policy.tier} · {money(d.policy.excess)} excess</p></div>
        <div><p className={lab}>Inspection / quote</p><p className="font-bold">{d.booking ? `${d.booking.status}${quote > 0 ? ` · ${money(quote)}` : ' · no quote yet'}` : 'Not booked yet'}</p></div>
        <div><p className={lab}>Decision</p><p className="font-bold">{c.statusLabel}</p>{c.insurerPays != null && <p className="text-muted">Insurer {money(c.insurerPays)} · customer {money(c.customerPays)}</p>}</div>
      </div>

      <div className="rounded-xl bg-background border border-border p-3 space-y-1">
        <p className={lab}>Inspection findings (the quote follows these)</p>
        {d.inspection ? <><p className="text-xs">{d.inspection.findings}</p><p className="text-[11px] text-muted">Recorded {String(d.inspection.at).slice(0, 10)}</p></> : <p className="text-xs text-amber-600 font-bold">Not recorded yet. The workshop can’t quote, and the claim can’t be decided, until it is.</p>}
      </div>

      {ev && (
        <div className="rounded-xl bg-background border border-border p-3 space-y-2">
          <p className={lab}>Service history for the underwriter</p>
          <p className={cn('font-bold text-xs', ev.compliant ? 'text-emerald-600' : 'text-amber-600')}>{ev.summary}</p>
          {ev.records.length > 0 && <ul className="text-xs text-muted space-y-0.5">{ev.records.map((r: any, i: number) => <li key={i}>{r.date} · {r.mileage ? `${r.mileage.toLocaleString('en-NZ')} km · ` : ''}{r.work} · {r.provider}</li>)}</ul>}
          {ev.gaps.map((g: any, i: number) => <p key={i} className="text-xs text-amber-600">Gap: {g.from} → {g.to} ({g.months} months{g.km != null ? `, ${g.km.toLocaleString('en-NZ')} km` : ''})</p>)}
        </div>
      )}

      {!settled && (
        <div className="rounded-xl border border-border p-3 space-y-3">
          <p className={lab}>Decide the claim</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><p className={lab}>Repair total {quote > 0 ? `(quote ${money(quote)})` : '(required)'}</p><input className={inp} inputMode="decimal" value={total} onChange={e => setTotal(e.target.value)} placeholder={quote > 0 ? String(quote) : ''} /></div>
            <div><p className={lab}>Insurer covers (optional override)</p><input className={inp} inputMode="decimal" value={covered} onChange={e => setCovered(e.target.value)} placeholder="Total less excess" /></div>
          </div>
          <input className={inp} value={note} onChange={e => setNote(e.target.value)} placeholder="Note to the customer (needed to decline)" />
          {split && <p className="text-xs text-muted">Insurer pays <b className="text-foreground">{money(split.insurerPays)}</b> · customer pays <b className="text-foreground">{money(split.customerPays)}</b>{split.overLimit > 0 ? ` (over the ${money(rates.claimLimit[d.policy.tier as 1 | 2])} limit by ${money(split.overLimit)})` : ''}</p>}
          <div className="flex gap-2">
            <Button size="sm" disabled={!split || !d.inspection} className="bg-emerald-600 text-white" onClick={() => done(() => call(`/api/admin/mbi/claims/${id}/decision`, { decision: 'approve', repairTotal: Number(total) || undefined, coveredAmount: covered, note }), 'Approved. The customer now only pays their share.')}>Approve</Button>
            <Button size="sm" variant="outline" disabled={!note.trim()} onClick={() => done(() => call(`/api/admin/mbi/claims/${id}/decision`, { decision: 'decline', note }), 'Declined.')}>Decline</Button>
          </div>
        </div>
      )}

      {c.status !== 'declined' && c.insurerPays != null && (
        <div className="rounded-xl border border-border p-3 space-y-2">
          <p className={lab}>The money: insurer → Torqued → workshop</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={pdf}>Insurer invoice (PDF)</Button>
            <Button size="sm" variant="outline" onClick={() => done(() => call(`/api/admin/mbi/claims/${id}/status`, { status: 'insurer_invoiced' }), 'Marked as invoiced.')}>Mark invoiced</Button>
            <Button size="sm" variant="outline" onClick={() => done(() => call(`/api/admin/mbi/claims/${id}/status`, { status: 'insurer_paid' }), 'Insurer payment recorded.')}>Insurer paid us</Button>
            <Button size="sm" variant="outline" onClick={() => done(() => call(`/api/admin/mbi/claims/${id}/status`, { status: 'mechanic_paid' }), 'Workshop payment recorded.')}>We paid the workshop</Button>
          </div>
        </div>
      )}
    </div>
  );
};
