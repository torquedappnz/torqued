// Money on a customer's account: the two balances, credit paid onto it, and (for business
// accounts) statements.
import React, { useEffect, useState } from 'react';
import { mechanicFetch } from '../lib/mechanicFetch';
import { addMonths, monthOf } from '../lib/statements';
import { Button } from './Button';

export interface Position { paid: number; balance: number; credits: { id: string; amount: number; method: string; note: string | null; at: string; voided: boolean }[]; }
const money = (n: number) => `$${Math.abs(n).toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const input = 'bg-background border border-border rounded-xl px-3 h-10 text-sm text-foreground outline-none focus:border-torqued-red';
const METHODS = [['bank_transfer', 'Bank transfer'], ['eftpos', 'EFTPOS'], ['cash', 'Cash'], ['internal', 'Internal / account'], ['other', 'Other']];
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

async function api(path: string, body?: unknown) {
  const r = await mechanicFetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
  return d;
}

/** `jobs` are the figures worked out from this customer's jobs, used until there's an account. */
export function AccountPanel({ customer, jobs, onAccount }: { customer: any; jobs: { paid: number; owing: number }; onAccount: (account: any) => void }) {
  const account = customer.account;
  const [position, setPosition] = useState<Position | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ amount: '', method: 'bank_transfer', note: '' });
  const [period, setPeriod] = useState(() => monthOf(today()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    setPosition(null);
    if (account?.id) api(`/api/mechanic/account-summary?accountId=${account.id}`).then(setPosition).catch(e => setError(e.message));
  }, [account?.id]);

  const act = async (work: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('');
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const addCredit = (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => {
      const d = await api('/api/mechanic/account-credit', { accountId: account?.id, customer: account ? undefined : { name: customer.name, email: customer.email, phone: customer.phone, regos: customer.regos }, amount: form.amount, method: form.method, note: form.note });
      setPosition(d); setAdding(false); setForm({ amount: '', method: 'bank_transfer', note: '' });
      onAccount(d.account);   // the customer list shows the balance too
      setNotice('Credit added.');
    });
  };
  const voidCredit = (id: string) => {
    if (!window.confirm('Remove this credit? Use this only for an entry made by mistake.')) return;
    act(async () => { setPosition(await api('/api/mechanic/account-credit/void', { id })); onAccount(account); });
  };
  const statement = (email: boolean) => act(async () => {
    const d = await api('/api/mechanic/account-statement', { accountId: account.id, period, email });
    if (email && d.emailed) return setNotice(`Statement emailed to ${d.sentTo}.`);
    if (email) setError(d.reason || 'The statement wasn’t emailed.');
    const a = document.createElement('a');
    a.href = `data:application/pdf;base64,${d.pdfBase64}`; a.download = d.filename; a.click();
  });

  const paid = position?.paid ?? jobs.paid;
  const balance = position?.balance ?? jobs.owing;
  const months = Array.from({ length: 13 }, (_, i) => addMonths(monthOf(today()), -i));
  const label = (p: string, i: number) => {
    const name = new Date(`${p}-01T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', month: 'long', year: 'numeric' });
    return i === 0 ? `${name} (so far)` : name;
  };
  const stat = (title: string, value: string, cls: string) => (
    <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</p><p className={`text-2xl font-bold mt-1 tabular-nums ${cls}`}>{value}</p></div>
  );
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {stat('Paid to date', money(paid), 'text-emerald-600')}
        {stat(balance < 0 ? 'Credit balance' : 'Owing balance', money(balance), balance < 0 ? 'text-emerald-600' : balance > 0 ? 'text-torqued-red' : 'text-foreground')}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="bg-torqued-red text-white" onClick={() => setAdding(v => !v)}>Add credit</Button>
        {account?.customer_type === 'business' && <>
          <span className="flex-1" />
          <select aria-label="Statement month" className={input} value={period} onChange={e => setPeriod(e.target.value)}>
            {months.map((p, i) => <option key={p} value={p}>{label(p, i)}</option>)}
          </select>
          <Button size="sm" variant="outline" className="border-border text-foreground" disabled={busy} onClick={() => statement(false)}>Download statement</Button>
          <Button size="sm" variant="outline" className="border-border text-foreground" disabled={busy || !account.email} title={account.email ? `Email to ${account.email}` : 'Add an email to this account first'} onClick={() => statement(true)}>Email it</Button>
        </>}
      </div>
      {account?.customer_type === 'business' && <p className="text-xs text-muted">
        {account.auto_statement === false ? 'Monthly statements are switched off for this account.' : account.email ? `Last month’s statement is emailed to ${account.email} on the 1st.` : 'Add an email to this account to send monthly statements.'}
      </p>}
      {adding && <form onSubmit={addCredit} className="rounded-2xl border border-border bg-card p-4 flex flex-wrap gap-2 items-center">
        <input aria-label="Credit amount" className={`${input} w-32`} inputMode="decimal" placeholder="Amount $" required value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
        <select aria-label="How it was paid" className={input} value={form.method} onChange={e => setForm(f => ({ ...f, method: e.target.value }))}>{METHODS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        <input aria-label="Note" className={`${input} flex-1 min-w-40`} placeholder="Note (optional)" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
        <Button size="sm" variant="outline" className="border-border text-foreground" disabled={busy}>Save credit</Button>
      </form>}
      {error && <p role="alert" className="text-sm font-bold text-torqued-red">{error}</p>}
      {notice && <p role="status" className="text-sm font-bold text-emerald-500">{notice}</p>}
      {!!position?.credits.length && <ul className="rounded-2xl border border-border bg-card px-4 divide-y divide-border">
        {position.credits.map(c => (
          <li key={c.id} className={`py-2.5 flex items-center gap-3 text-sm ${c.voided ? 'line-through opacity-60' : ''}`}>
            <span className="flex-1 text-muted">Account credit · {new Date(c.at).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })} · {c.method.replace(/_/g, ' ')}{c.note ? ` · ${c.note}` : ''}</span>
            <span className="font-bold tabular-nums text-foreground">{money(c.amount)}</span>
            {!c.voided && <button type="button" className="text-xs font-bold text-torqued-red" onClick={() => voidCredit(c.id)}>Remove</button>}
          </li>
        ))}
      </ul>}
    </div>
  );
}
