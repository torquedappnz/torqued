// Mechanical breakdown insurance, customer side: the /insurance landing page and the Insurance
// section of the customer portal (cover, quote and buy, claims).
import React, { useEffect, useState } from 'react';
import { ShieldCheck, Wrench, FileSearch, ClipboardCheck, BadgeCheck, ChevronRight, Lock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Logo } from './Logo';
import { Button } from './Button';
import { cn } from '../utils';
import { COVER_CONDITIONS, COVER_EXCLUSIONS, DEFAULT_RATES, paymentSchedule, type PayPlan } from '../lib/mbi';
import { INTENT_KEY, loadMbiStatus, mbiFetch, money, openPdf, setStaffKey, type MbiStatus } from '../lib/mbiClient';

const inputCls = 'w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red';
const card = 'bg-card border border-border rounded-2xl p-5';

const STEPS = [
  { icon: ClipboardCheck, title: 'Start a claim', text: 'Tell us what’s going wrong with the car.' },
  { icon: FileSearch, title: 'Get it inspected', text: 'A Torqued workshop inspects and diagnoses it for a $99 inspection fee.' },
  { icon: Wrench, title: 'Get a quote', text: 'The workshop writes up the repair and the price.' },
  { icon: BadgeCheck, title: 'Approved', text: 'Once the insurer approves it, book the repair as normal.' },
  { icon: ShieldCheck, title: 'Pay your excess only', text: 'The insurer pays its share. You pay the excess at checkout.' },
];

// ── /insurance ──────────────────────────────────────────────────────────────

export const InsuranceLanding: React.FC<{ onBack: () => void; onOpenPortal: (intent: 'quote' | 'claim') => void }> = ({ onBack, onOpenPortal }) => {
  const [status, setStatus] = useState<MbiStatus | null>(null);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const refresh = () => loadMbiStatus().then(setStatus);
  useEffect(() => {
    refresh();
    // Not for search engines until it is switched on.
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
    return () => { m.remove(); };
  }, []);

  const staffLogin = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const d = await r.json();
      if (!r.ok) { setErr(d.error || 'Sign-in failed'); return; }
      setStaffKey(d.key); setPassword(''); await refresh();
    } catch { setErr('Could not connect.'); } finally { setBusy(false); }
  };

  if (!status) return <div className="min-h-screen bg-background flex items-center justify-center text-muted text-sm">Loading…</div>;

  // Not open to the public yet: only a signed-in admin gets past this.
  if (!status.ready || (!status.open && !status.staff)) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-card border border-border rounded-3xl p-8 space-y-4">
          <Logo />
          <div className="flex items-center gap-2 text-muted"><Lock size={16} /><span className="text-[10px] font-black uppercase tracking-widest">Staff preview</span></div>
          <h1 className="text-2xl font-black tracking-tight">This page isn’t open yet</h1>
          <p className="text-sm text-muted">{status.ready ? 'Sign in with your Torqued admin account to preview it.' : 'Insurance isn’t set up yet.'}</p>
          {status.ready && (<>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Admin email" className={inputCls} />
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" onKeyDown={e => { if (e.key === 'Enter') staffLogin(); }} className={inputCls} />
            {err && <p className="text-xs text-torqued-red font-bold">{err}</p>}
            <Button fullWidth onClick={staffLogin} disabled={busy || !email || !password} className="bg-torqued-red text-white h-12 font-black uppercase tracking-widest">{busy ? 'Signing in…' : 'Sign in'}</Button>
          </>)}
          <button onClick={onBack} className="w-full text-xs font-bold text-muted hover:text-foreground py-2">Back to Torqued</button>
        </div>
      </div>
    );
  }

  const R = DEFAULT_RATES;
  return (
    <div className="min-h-screen bg-background text-foreground">
      {!status.open && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold text-center px-4 py-2">
          Staff preview. Customers can’t see this page until insurance is switched on in the admin back-office.
          <button onClick={() => { setStaffKey(''); refresh(); }} className="underline ml-3">Sign out of preview</button>
        </div>
      )}
      <header className="max-w-5xl mx-auto px-4 py-5 flex items-center justify-between"><Logo /><button onClick={onBack} className="text-xs font-bold text-muted hover:text-foreground">Back to Torqued</button></header>

      <section className="max-w-5xl mx-auto px-4 pt-10 pb-12 text-center space-y-5">
        <p className="text-[11px] font-black uppercase tracking-[0.25em] text-torqued-red">Torqued Cover</p>
        <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-[1.05]">Mechanical breakdown cover<br />with claims that actually move.</h1>
        <p className="text-muted max-w-2xl mx-auto text-base md:text-lg">Cover for the big repair bills. When something goes wrong, we inspect it, quote it and book it in. Your insurer pays its share and you pay your excess, nothing more.</p>
        <div className="flex flex-wrap gap-3 justify-center pt-2">
          <Button size="lg" onClick={() => onOpenPortal('quote')} className="bg-torqued-red text-white font-black">Get covered <ChevronRight size={18} className="inline ml-1" /></Button>
          <Button size="lg" variant="outline" onClick={() => onOpenPortal('claim')} className="font-black">Start an MBI claim</Button>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-12 space-y-4">
        <h2 className="text-2xl font-black tracking-tight">How a claim works</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className={card}>
              <div className="flex items-center gap-2 mb-2"><span className="w-7 h-7 rounded-full bg-torqued-red/15 text-torqued-red text-xs font-black flex items-center justify-center">{i + 1}</span><s.icon size={16} className="text-torqued-red" /></div>
              <p className="font-bold text-sm">{s.title}</p><p className="text-xs text-muted mt-1 leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
        <div className={cn(card, 'text-sm')}>
          <p className="font-bold">Example: a $2,000 repair bill</p>
          <p className="text-muted mt-1">Your policy pays <span className="text-foreground font-bold">$1,600</span>. You pay a <span className="text-foreground font-bold">$400</span> excess at checkout. If the insurer questions whether the car was serviced, we show them its Torqued service history.</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-12 space-y-4">
        <h2 className="text-2xl font-black tracking-tight">Two tiers, a price you can see up front</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <div className={card}><p className="text-[10px] font-black uppercase tracking-widest text-torqued-red">Tier 1 · Everyday</p><p className="font-bold mt-1">Most petrol and hybrid cars</p><p className="text-sm text-muted mt-1">A hybrid Corolla, a Mazda Demio, a Suzuki Swift. Hybrids carry a small loading.</p></div>
          <div className={card}><p className="text-[10px] font-black uppercase tracking-widest text-torqued-red">Tier 2 · European &amp; turbo</p><p className="font-bold mt-1">Audi, Volkswagen, anything European, anything turbo</p><p className="text-sm text-muted mt-1">Costly parts and complex engines, so cover costs more.</p></div>
        </div>
        <p className="text-sm text-muted">Choose a $250 or $500 excess, and 1, 2 or 3 years of cover. Pay once, split it into four with Afterpay or Klarna, or pay monthly. We price your car as soon as you enter the plate.</p>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-16 grid md:grid-cols-2 gap-3">
        <div className={card}><p className="font-black text-sm uppercase tracking-wide mb-2">The conditions</p><ul className="text-sm text-muted space-y-1.5 list-disc pl-5">{COVER_CONDITIONS.map(c => <li key={c}>{c}</li>)}</ul></div>
        <div className={card}><p className="font-black text-sm uppercase tracking-wide mb-2">What isn’t covered</p><ul className="text-sm text-muted space-y-1.5 list-disc pl-5">{COVER_EXCLUSIONS.map(c => <li key={c}>{c}</li>)}</ul></div>
        <p className="md:col-span-2 text-[11px] text-muted">Cover is arranged through our insurance partner. Up to ${R.claimLimit[1].toLocaleString('en-NZ')} per claim on Everyday and ${R.claimLimit[2].toLocaleString('en-NZ')} on European & Turbo, once the waiting period has passed. The full policy wording applies.</p>
      </section>
    </div>
  );
};

// ── In the customer portal ──────────────────────────────────────────────────

interface Option { excess: 250 | 500; term: 1 | 2 | 3; total: number; perYear: number; perMonth: number; monthlyTotal: number; fortnightly: number; lines: { label: string; amount: number }[] }
interface Quote { car: { rego: string; make: string; model: string; variant?: string; year: number; odometer: number | null }; isNew: boolean; classification: { tier: 1 | 2; european: boolean; turbo: boolean; hybrid: boolean; eligible: boolean; blockers: string[]; reasons: string[] }; options: Option[] }

export interface InsuranceClaimHandoff { id: string; number: string; rego: string; description: string }

export const InsurancePanel: React.FC<{ onBookInspection: (claim: InsuranceClaimHandoff) => void; startAt?: 'quote' | 'claim' | null }> = ({ onBookInspection, startAt }) => {
  const [data, setData] = useState<any>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [tab, setTab] = useState<'cover' | 'quote' | 'claims'>(startAt === 'quote' ? 'quote' : startAt === 'claim' ? 'claims' : 'cover');
  const load = async () => {
    const r = await mbiFetch('/api/mbi/overview');
    if (!r.ok) { setLoadErr(r.status === 404 ? 'Insurance isn’t available yet.' : (await r.json().catch(() => ({}))).error || 'Could not load your insurance.'); return; }
    setData(await r.json()); setLoadErr(null);
  };
  useEffect(() => { load(); }, []);

  if (loadErr) return <div className={cn(card, 'text-sm text-muted')}>{loadErr}</div>;
  if (!data) return <div className="text-sm text-muted p-6">Loading…</div>;
  return (
    <div className="space-y-5">
      {data.preview && <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold px-4 py-2.5">Staff preview. Policies made here are test policies and no money is taken.</div>}
      <div className="flex items-center gap-3"><ShieldCheck className="text-torqued-red" size={26} /><h2 className="text-2xl font-black tracking-tight">Torqued Cover</h2></div>
      <div className="flex gap-2 flex-wrap">
        {([['cover', 'My cover'], ['quote', 'Get covered'], ['claims', 'Claims']] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={cn('px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest border transition-all', tab === id ? 'bg-torqued-red text-white border-torqued-red' : 'border-border text-muted hover:text-foreground')}>{label}</button>
        ))}
      </div>
      {tab === 'cover' && <PolicyList data={data} onQuote={() => setTab('quote')} onChanged={load} />}
      {tab === 'quote' && <QuoteWizard data={data} onDone={async () => { await load(); setTab('cover'); }} />}
      {tab === 'claims' && <Claims data={data} onChanged={load} onBookInspection={onBookInspection} />}
    </div>
  );
};

const POLICY_TONE: Record<string, string> = { active: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30', pending_underwriter: 'bg-amber-500/10 text-amber-600 border-amber-500/30', awaiting_payment: 'bg-amber-500/10 text-amber-600 border-amber-500/30', expired: 'bg-muted/10 text-muted border-border', cancelled: 'bg-muted/10 text-muted border-border' };
const POLICY_TEXT: Record<string, string> = { active: 'Active', pending_underwriter: 'Waiting for our insurer', awaiting_payment: 'Awaiting payment', expired: 'Expired', cancelled: 'Cancelled' };
const Pill: React.FC<{ tone?: string; children: React.ReactNode }> = ({ tone, children }) => <span className={cn('text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border', tone || 'border-border text-muted')}>{children}</span>;

const PolicyList: React.FC<{ data: any; onQuote: () => void; onChanged: () => void }> = ({ data, onQuote, onChanged }) => {
  const [busy, setBusy] = useState<string | null>(null);
  const cancel = async (id: string) => {
    if (!window.confirm('Cancel this policy?')) return;
    setBusy(id); await mbiFetch(`/api/mbi/policies/${id}/cancel`, { method: 'POST' }); setBusy(null); onChanged();
  };
  if (!data.policies.length) return (
    <div className={cn(card, 'text-center space-y-3')}>
      <p className="font-bold">No cover yet</p><p className="text-sm text-muted">Enter your plate and see your price in seconds.</p>
      <Button onClick={onQuote} className="bg-torqued-red text-white">Get covered</Button>
    </div>
  );
  return (
    <div className="space-y-3">
      {data.policies.map((p: any) => (
        <div key={p.id} className={cn(card, 'space-y-3')}>
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div><p className="font-bold">{p.car} <span className="text-muted font-normal">· {p.rego}</span></p><p className="text-xs text-muted">{p.number}</p></div>
            <div className="flex gap-2">{p.test && <Pill tone="border-amber-500/30 text-amber-600">Test</Pill>}<Pill tone={POLICY_TONE[p.status]}>{POLICY_TEXT[p.status] || p.status}</Pill></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <Fact k="Tier" v={`Tier ${p.tier}${p.hybrid ? ' · Hybrid' : ''}`} /><Fact k="Excess" v={money(p.excess)} />
            <Fact k="Length" v={`${p.term} year${p.term > 1 ? 's' : ''}`} /><Fact k="Premium" v={money(p.premium)} />
            {p.start && <Fact k="Starts" v={p.start} />}{p.end && <Fact k="Ends" v={p.end} />}
            {p.claimableFrom && <Fact k="Claims open" v={p.claimableFrom} />}
          </div>
          <button onClick={async () => { const e = await openPdf(`/api/mbi/policies/${p.id}/coc.pdf`); if (e) window.alert(e); }} className="text-xs font-bold text-torqued-red underline mr-4">Download Conditions of Cover (PDF)</button>
          {['pending_underwriter', 'awaiting_payment'].includes(p.status) && (
            <button onClick={() => cancel(p.id)} disabled={busy === p.id} className="text-xs font-bold text-muted hover:text-torqued-red">{busy === p.id ? 'Cancelling…' : 'Cancel this policy'}</button>
          )}
        </div>
      ))}
    </div>
  );
};
const Fact: React.FC<{ k: string; v: string }> = ({ k, v }) => <div><p className="text-[10px] font-black uppercase tracking-widest text-muted">{k}</p><p className="font-bold mt-0.5">{v}</p></div>;

const QuoteWizard: React.FC<{ data: any; onDone: () => void }> = ({ data, onDone }) => {
  const [rego, setRego] = useState(''); const [odo, setOdo] = useState(''); const [commercial, setCommercial] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [excess, setExcess] = useState<250 | 500>(250); const [term, setTerm] = useState<1 | 2 | 3>(1); const [plan, setPlan] = useState<PayPlan>('lump');
  const [d, setD] = useState({ private: false, serviced: false, terms: false });

  const price = async (plate: string) => {
    setBusy(true); setErr(null); setQuote(null);
    try {
      const r = await mbiFetch('/api/mbi/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rego: plate, odometer: Number(odo) || undefined, use: commercial ? 'commercial' : 'private' }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || 'Could not price that car.'); return; }
      setQuote(j); setRego(j.car.rego);
    } catch { setErr('Could not connect.'); } finally { setBusy(false); }
  };
  const buy = async () => {
    if (!quote) return;
    setBusy(true); setErr(null);
    try {
      const r = await mbiFetch('/api/mbi/policies', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rego: quote.car.rego, odometer: Number(odo) || quote.car.odometer || undefined, excess, term, plan, declarations: d }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || 'Could not save the policy.'); return; }
      onDone();
    } catch { setErr('Could not connect.'); } finally { setBusy(false); }
  };
  const opt = quote?.options.find(o => o.excess === excess && o.term === term);
  const sched = opt ? paymentSchedule(opt as any, plan) : null;

  return (
    <div className="space-y-4">
      <div className={cn(card, 'space-y-3')}>
        <p className="font-bold text-sm">1. Which car?</p>
        {data.garage.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.garage.map((g: any) => (
              <button key={g.rego} onClick={() => price(g.rego)} disabled={busy} className={cn('px-3 py-2 rounded-xl border text-left text-xs', quote?.car.rego === g.rego ? 'border-torqued-red bg-torqued-red/10' : 'border-border hover:border-torqued-red/50')}>
                <span className="font-bold block">{g.year} {g.make} {g.model}</span><span className="text-muted">{g.rego}{g.eligible ? ` · Tier ${g.tier}` : ' · Not covered'}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={rego} onChange={e => setRego(e.target.value.toUpperCase())} placeholder="Or enter a plate" className={cn(inputCls, 'uppercase sm:max-w-[200px]')} maxLength={8} />
          <input value={odo} onChange={e => setOdo(e.target.value.replace(/\D/g, ''))} placeholder="Odometer (km)" inputMode="numeric" className={cn(inputCls, 'sm:max-w-[180px]')} />
          <Button onClick={() => price(rego)} disabled={!rego || busy} className="bg-torqued-red text-white">{busy ? 'Checking…' : 'Get my price'}</Button>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" checked={commercial} onChange={e => setCommercial(e.target.checked)} /> This car is used commercially (taxi, courier, rideshare, hire)</label>
        {err && <p className="text-xs text-torqued-red font-bold">{err}</p>}
      </div>

      {quote && !quote.classification.eligible && (
        <div className={cn(card, 'border-amber-500/40 space-y-1')}>
          <p className="font-bold flex items-center gap-2"><AlertTriangle size={16} className="text-amber-500" /> {quote.car.year} {quote.car.make} {quote.car.model} can’t be covered</p>
          {quote.classification.blockers.map(b => <p key={b} className="text-sm text-muted">{b}</p>)}
        </div>
      )}

      {quote && quote.classification.eligible && (<>
        <div className={cn(card, 'space-y-2')}>
          <p className="font-bold">{quote.car.year} {quote.car.make} {quote.car.model} <span className="text-muted font-normal">· {quote.car.rego}</span></p>
          <div className="flex flex-wrap gap-2"><Pill tone="border-torqued-red/40 text-torqued-red">Tier {quote.classification.tier}</Pill>{quote.classification.reasons.map(r => <Pill key={r}>{r}</Pill>)}</div>
        </div>
        <div className={cn(card, 'space-y-3')}>
          <p className="font-bold text-sm">2. Choose your cover</p>
          <div className="grid grid-cols-2 gap-2">{([250, 500] as const).map(e => <Choice key={e} on={excess === e} onClick={() => setExcess(e)} title={`$${e} excess`} sub={e === 500 ? 'Lower price' : 'Pay less when you claim'} />)}</div>
          <div className="grid grid-cols-3 gap-2">{([1, 2, 3] as const).map(t => { const o = quote.options.find(x => x.excess === excess && x.term === t)!; return <Choice key={t} on={term === t} onClick={() => setTerm(t)} title={`${t} year${t > 1 ? 's' : ''}`} sub={money(o.total)} />; })}</div>
          <p className="font-bold text-sm pt-2">3. How would you like to pay?</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {([['lump', 'Pay once'], ['afterpay', 'Afterpay'], ['klarna', 'Klarna'], ['monthly', 'Monthly']] as const).map(([id, label]) => <Choice key={id} on={plan === id} onClick={() => setPlan(id)} title={label} sub={opt ? (id === 'monthly' ? `${money(opt.perMonth)}/mo` : id === 'lump' ? money(opt.total) : `4 × ${money(opt.fortnightly)}`) : ''} />)}
          </div>
          {opt && sched && (
            <div className="rounded-xl bg-background border border-border p-3 text-sm space-y-1">
              {opt.lines.map(l => <div key={l.label} className="flex justify-between text-muted"><span>{l.label}</span><span>{l.amount < 0 ? '−' : ''}{money(Math.abs(l.amount))}</span></div>)}
              <div className="flex justify-between font-black pt-1 border-t border-border"><span>{plan === 'monthly' ? `Total (${sched.count} payments)` : 'Total'}</span><span>{money(sched.total)}</span></div>
              {sched.count > 1 && <p className="text-xs text-muted">{sched.count} payments of {money(sched.today)}, every {sched.every}{plan === 'monthly' ? '. Paying monthly costs a little more than paying once.' : '.'}</p>}
              <p className="text-xs text-muted">GST included.</p>
            </div>
          )}
        </div>
        <div className={cn(card, 'space-y-2')}>
          <p className="font-bold text-sm">4. Confirm</p>
          {([['private', 'This car is for private use only, not commercial.'], ['serviced', 'It is serviced in line with the manufacturer’s guidelines, and I can show the service history.'], ['terms', 'I’ve read the conditions and exclusions below.']] as const).map(([k, label]) => (
            <label key={k} className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={(d as any)[k]} onChange={e => setD({ ...d, [k]: e.target.checked })} />{label}</label>
          ))}
          <details className="text-xs text-muted"><summary className="cursor-pointer font-bold">Conditions and exclusions</summary>
            <ul className="list-disc pl-5 mt-2 space-y-1">{[...(data.conditions || COVER_CONDITIONS), ...(data.exclusions || COVER_EXCLUSIONS).map((e: string) => `Not covered: ${e}`)].map((t: string) => <li key={t}>{t}</li>)}</ul>
          </details>
          <Button fullWidth onClick={buy} disabled={busy || !d.private || !d.serviced || !d.terms} className="bg-torqued-red text-white h-12 font-black uppercase tracking-widest">{busy ? 'Saving…' : data.preview ? 'Save test policy' : 'Continue'}</Button>
        </div>
      </>)}
    </div>
  );
};
const Choice: React.FC<{ on: boolean; onClick: () => void; title: string; sub?: string }> = ({ on, onClick, title, sub }) => (
  <button onClick={onClick} className={cn('rounded-xl border p-3 text-left transition-all', on ? 'border-torqued-red bg-torqued-red/10' : 'border-border hover:border-torqued-red/40')}>
    <span className="block text-sm font-bold">{title}</span>{sub && <span className="block text-xs text-muted mt-0.5">{sub}</span>}
  </button>
);

const Claims: React.FC<{ data: any; onChanged: () => void; onBookInspection: (c: InsuranceClaimHandoff) => void }> = ({ data, onChanged, onBookInspection }) => {
  const claimable = data.policies.filter((p: any) => p.status === 'active' || (p.test && p.status !== 'cancelled'));
  const [policyId, setPolicyId] = useState<string>(claimable[0]?.id || '');
  const [desc, setDesc] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await mbiFetch('/api/mbi/claims', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ policyId, description: desc }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || 'Could not start the claim.'); return; }
      setDesc(''); await onChanged();
      onBookInspection({ id: j.claim.id, number: j.claim.number, rego: j.claim.rego, description: j.claim.description });
    } catch { setErr('Could not connect.'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <div className={cn(card, 'space-y-3')}>
        <p className="font-bold">Start an MBI claim</p>
        {!claimable.length ? <p className="text-sm text-muted">You need an active policy to make a claim.</p> : (<>
          {claimable.length > 1 && <select value={policyId} onChange={e => setPolicyId(e.target.value)} className={inputCls}>{claimable.map((p: any) => <option key={p.id} value={p.id}>{p.car} · {p.rego}</option>)}</select>}
          <textarea rows={4} value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe the problem: what happens, when it started, any warning lights or noises." className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-torqued-red resize-none" />
          <p className="text-xs text-muted">Next you’ll book a Torqued workshop to inspect and diagnose it. The inspection fee is $99.</p>
          {err && <p className="text-xs text-torqued-red font-bold">{err}</p>}
          <Button onClick={start} disabled={busy || desc.trim().length < 10} className="bg-torqued-red text-white">{busy ? 'Starting…' : 'Describe it & book the inspection'}</Button>
        </>)}
      </div>
      {data.claims.map((c: any) => (
        <div key={c.id} className={cn(card, 'space-y-2')}>
          <button onClick={() => setOpen(open === c.id ? null : c.id)} className="w-full flex items-center justify-between gap-3 text-left">
            <span><span className="font-bold text-sm">{c.number}</span> <span className="text-muted text-xs">· {c.rego}</span><span className="block text-xs text-muted line-clamp-1">{c.description}</span></span>
            <Pill tone={c.status === 'approved' ? POLICY_TONE.active : c.status === 'declined' ? 'border-torqued-red/40 text-torqued-red' : undefined}>{c.statusLabel}</Pill>
          </button>
          {open === c.id && <ClaimDetail id={c.id} claim={c} onBookInspection={onBookInspection} />}
        </div>
      ))}
    </div>
  );
};

const ClaimDetail: React.FC<{ id: string; claim: any; onBookInspection: (c: InsuranceClaimHandoff) => void }> = ({ id, claim, onBookInspection }) => {
  const [d, setD] = useState<any>(null);
  useEffect(() => { mbiFetch(`/api/mbi/claims/${id}`).then(r => r.ok ? r.json() : null).then(setD); }, [id]);
  if (!d) return <p className="text-xs text-muted">Loading…</p>;
  const c = d.claim, split = c.insurerPays != null && c.status !== 'declined' ? { insurer: c.insurerPays, you: c.customerPays } : d.preview ? { insurer: d.preview.insurerPays, you: d.preview.customerPays } : null;
  return (
    <div className="space-y-3 pt-2 border-t border-border text-sm">
      <p className="text-muted">{c.description}</p>
      {!d.booking && c.status === 'lodged' && <Button size="sm" onClick={() => onBookInspection({ id: c.id, number: c.number, rego: c.rego, description: c.description })} className="bg-torqued-red text-white">Book the $99 inspection</Button>}
      {d.booking && (
        <div className="text-xs space-y-1">
          <p className="text-muted">Step 1 · Inspection booked{d.inspection ? ' · done' : ' · the workshop is yet to record its findings'}</p>
          {d.inspection && <p className="rounded-lg bg-background border border-border p-2 text-muted"><span className="font-black uppercase tracking-widest text-[10px]">What the workshop found</span><br />{d.inspection.findings}</p>}
          <p className="text-muted">Step 2 · Quote{d.booking.quoteTotal > 0 ? `: ${money(d.booking.quoteTotal)}` : d.inspection ? ': being written' : ': after the inspection'}</p>
        </div>
      )}
      {split && (
        <div className="rounded-xl bg-background border border-border p-3 space-y-1">
          <div className="flex justify-between"><span className="text-muted">Your policy pays</span><span className="font-black text-emerald-600">{money(split.insurer)}</span></div>
          <div className="flex justify-between"><span className="text-muted">You pay (excess)</span><span className="font-black">{money(split.you)}</span></div>
          {c.status !== 'approved' && c.status !== 'declined' && <p className="text-[11px] text-muted">Estimate until the insurer approves the claim.</p>}
        </div>
      )}
      {c.status === 'declined' && c.decisionNote && <p className="text-xs text-torqued-red font-bold">{c.decisionNote}</p>}
      {c.status === 'approved' && <p className="text-xs text-emerald-600 font-bold flex items-center gap-1"><CheckCircle2 size={14} /> Approved. Book the repair as normal and you’ll only pay your share.</p>}
      {d.evidence && (
        <div className="text-xs space-y-1">
          <p className="font-black uppercase tracking-widest text-[10px] text-muted">Service history on file</p>
          <p className={d.evidence.compliant ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>{d.evidence.summary}</p>
        </div>
      )}
    </div>
  );
};

/** Where the portal should open: the landing page leaves the customer's intent here. */
export function takeInsuranceIntent(): 'quote' | 'claim' | null {
  try { const v = sessionStorage.getItem(INTENT_KEY); sessionStorage.removeItem(INTENT_KEY); return v === 'quote' || v === 'claim' ? v : null; } catch { return null; }
}
