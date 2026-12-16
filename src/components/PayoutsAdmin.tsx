import React, { useCallback, useEffect, useState } from 'react';
import { Button } from './Button';
import { ddmmyy } from '../lib/payouts';

const money = (cents: number) => `${cents < 0 ? '-' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const when = (iso: string) => new Date(iso).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' });
const sundayBefore = (iso: string, weeks: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - weeks * 7 * 864e5).toISOString().slice(0, 10);

function download(name: string, data: BlobPart) {
  const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
// Quoted, and never starting with a character a spreadsheet would run as a formula.
const csvText = (v: unknown) => `"${String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;

const field = 'w-full bg-background border border-border rounded-xl px-3 h-10 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red';
const th = 'py-2 pr-4 font-bold whitespace-nowrap';
const td = 'py-2.5 pr-4 align-top';

/** Accounts' weekly page: what each workshop is owed, checking bank accounts, and paying by bank file. */
export const PayoutsAdmin: React.FC<{ session: string }> = ({ session }) => {
  const [data, setData] = useState<any>(null);
  const [week, setWeek] = useState('');
  const [payDate, setPayDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<{ payerName: string; payerAccount: string; accountsEmail: string } | null>(null);

  const call = useCallback(async (path: string, body?: any) => {
    const res = await fetch(`/api/admin/payouts${path}`, {
      method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
      headers: { Authorization: `Bearer ${session}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Something went wrong. Please try again.');
    return res;
  }, [session]);

  const load = useCallback(async (weekEnding: string) => {
    const d = await (await call(weekEnding ? `?weekEnding=${weekEnding}` : '')).json();
    setData(d); setWeek(d.weekEnding); setPayDate(p => p && p >= d.today ? p : d.today);
  }, [call]);

  const act = async (job: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await job(); } catch (e: any) { setError(e?.message || 'Something went wrong. Please try again.'); } finally { setBusy(false); }
  };
  useEffect(() => { act(() => load('')); }, [load]);

  if (!data) return <p className={`text-sm ${error ? 'text-torqued-red font-bold' : 'text-muted'}`}>{error || 'Working out payouts…'}</p>;

  const draft = data.runs.find((r: any) => r.status === 'draft');
  const ready = data.workshops.filter((w: any) => !w.problem);
  const sum = (list: any[], k = 'net_cents') => list.reduce((t, x) => t + x[k], 0);
  const owed = sum(data.workshops.filter((w: any) => w.net_cents > 0));

  const downloadReport = () => {
    const c = (n: number) => (n / 100).toFixed(2);
    const rows = data.workshops.map((w: any) => [csvText(w.name), csvText(w.accountNo), csvText(w.bankName), csvText(w.bankNumber), w.jobs, c(w.gross_cents), c(w.refunded_cents), c(w.fee_cents), c(w.adjustment_cents), c(w.net_cents), csvText(w.problem || 'Ready to pay')].join(','));
    download(`Torqued-Payouts-${data.weekEnding}.csv`, ['Workshop,Torqued account,Bank account name,Bank account number,Jobs,Collected,Refunded,Card fees,Adjustments,Owed,Status', ...rows].join('\r\n'));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Payouts</h2>
          <p className="text-sm text-muted mt-1">{money(owed)} owed to workshops for jobs completed by {day(data.weekEnding)}.</p>
        </div>
        <div className="flex items-end gap-2 flex-wrap">
          <label className="text-xs text-muted">Week ending
            <select className={`${field} mt-1`} value={week} disabled={busy} onChange={e => act(() => load(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => sundayBefore(data.latestWeek, i)).map(s => <option key={s} value={s}>{day(s)}</option>)}
            </select>
          </label>
          <Button size="sm" variant="outline" onClick={downloadReport} disabled={!data.workshops.length}>Download report</Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm font-bold text-torqued-red">{error}</p>}

      {draft && (
        <section className="bg-card border border-torqued-red/40 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="font-black text-foreground">Payout in progress: {money(sum(draft.payout_items))} to {draft.payout_items.length} workshop{draft.payout_items.length === 1 ? '' : 's'}</h3>
            <p className="text-xs text-muted mt-1">Week ending {day(draft.week_ending)}, prepared by {draft.created_by}. Upload the file to your bank, approve it there, then mark it as paid.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead><tr className="text-muted">{['Pay to', 'Bank account', 'Particulars', 'Code', 'Reference'].map(h => <th key={h} className={th}>{h}</th>)}<th className={`${th} text-right`}>Amount</th></tr></thead>
              <tbody>{draft.payout_items.map((i: any) => (
                <tr key={i.mechanic_id} className="border-t border-border text-foreground">
                  <td className={td}>{i.bank_account_name}</td><td className={`${td} font-mono whitespace-nowrap`}>{i.bank_account_number}</td>
                  <td className={td}>Torqued</td><td className={`${td} font-mono`}>{ddmmyy(draft.week_ending)}</td><td className={`${td} font-mono`}>{i.account_no}</td>
                  <td className={`${td} text-right font-bold`}>{money(i.net_cents)}</td>
                </tr>))}</tbody>
            </table>
          </div>
          <div className="flex items-end gap-2 flex-wrap">
            <label className="text-xs text-muted">Payment date
              <input type="date" className={`${field} mt-1`} value={payDate} min={data.today} onChange={e => setPayDate(e.target.value)} />
            </label>
            <Button size="sm" className="bg-torqued-red text-white" disabled={busy || !data.settings.payer_account} onClick={() => act(async () => {
              const r = await call(`/runs/${draft.id}/file?payDate=${payDate}`); download(`Torqued-Deskbank-${draft.week_ending}.csv`, await r.blob());
            })}>Download Deskbank file</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => window.confirm(`Has your bank sent all ${draft.payout_items.length} payments (${money(sum(draft.payout_items))})? This can't be undone.`) && act(async () => { await call(`/runs/${draft.id}/paid`, {}); await load(week); })}>Mark as paid</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => window.confirm('Cancel this payout? Only do this if the payments were not sent. The jobs go back to being owed.') && act(async () => { await call(`/runs/${draft.id}/cancelled`, {}); await load(week); })}>Cancel payout</Button>
          </div>
          {!data.settings.payer_account && <p className="text-xs font-bold text-amber-600">Add the account Torqued pays from, below, to download the file.</p>}
        </section>
      )}

      {data.toCheck.length > 0 && (
        <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <div>
            <h3 className="font-black text-foreground">Bank accounts to check</h3>
            <p className="text-xs text-muted mt-1">Call the workshop on a number you already have and read the account back. Don't rely on an email or a number that changed recently.</p>
          </div>
          {data.toCheck.map((a: any) => (
            <div key={a.mechanic_id} className="border-t border-border pt-3 flex items-center justify-between gap-3 flex-wrap text-sm">
              <div>
                <p className="font-bold text-foreground">{a.profiles?.name} <span className="font-mono text-xs text-muted">{a.account_no}</span></p>
                <p className="text-foreground">{a.bank_account_name} · <span className="font-mono">{a.bank_account_number}</span></p>
                <p className="text-xs text-muted">{a.profiles?.legal_name ? `Legal name ${a.profiles.legal_name} · ` : ''}{a.profiles?.phone || 'No phone'} · Entered {when(a.bank_updated_at)}</p>
              </div>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => window.confirm(`Confirm you have checked ${a.bank_account_number} with ${a.profiles?.name}?`) && act(async () => { await call('/check-bank', { mechanicId: a.mechanic_id, bankNumber: a.bank_account_number }); await load(week); })}>Mark as checked</Button>
            </div>
          ))}
        </section>
      )}

      <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h3 className="font-black text-foreground">{draft ? 'Still owed' : 'Owed'}, week ending {day(data.weekEnding)}</h3>
          {!draft && <Button size="sm" className="bg-torqued-red text-white" disabled={busy || !ready.length} onClick={() => act(async () => { await call('/runs', { weekEnding: week }); await load(week); })}>Prepare payout{ready.length ? ` (${money(sum(ready))})` : ''}</Button>}
        </div>
        {data.workshops.length === 0 ? <p className="text-sm text-muted">Nothing owed.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead><tr className="text-muted"><th className={th}>Workshop</th><th className={th}>Bank account</th>{['Jobs', 'Collected', 'Refunded', 'Card fees', 'Adjustments', 'Owed'].map(h => <th key={h} className={`${th} text-right`}>{h}</th>)}</tr></thead>
              <tbody>{data.workshops.map((w: any) => (
                <tr key={w.mechanic_id} className="border-t border-border text-foreground">
                  <td className={td}><p className="font-bold">{w.name}</p><p className="font-mono text-muted">{w.accountNo}</p>{w.problem && <p className="text-amber-600 font-bold">{w.problem}</p>}</td>
                  <td className={td}>{w.bankNumber ? <><p>{w.bankName}</p><p className="font-mono whitespace-nowrap">{w.bankNumber}</p></> : '—'}</td>
                  <td className={`${td} text-right`}>{w.jobs}</td><td className={`${td} text-right`}>{money(w.gross_cents)}</td><td className={`${td} text-right`}>{money(w.refunded_cents)}</td>
                  <td className={`${td} text-right`}>{money(w.fee_cents)}</td><td className={`${td} text-right`}>{money(w.adjustment_cents)}</td><td className={`${td} text-right font-bold`}>{money(w.net_cents)}</td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
        {data.held.length > 0 && (
          <details className="text-xs">
            <summary className="cursor-pointer font-bold text-foreground">{data.held.length} payment{data.held.length === 1 ? '' : 's'} on hold ({money(sum(data.held, 'amount_cents'))})</summary>
            <ul className="mt-2 space-y-1 text-muted">{data.held.map((h: any, i: number) => <li key={i}>{h.name} · {h.rego || `#${h.booking_id}`} · {money(h.amount_cents)} · {h.reason}</li>)}</ul>
          </details>
        )}
      </section>

      <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h3 className="font-black text-foreground">Paying account</h3>
          {!form && <Button size="sm" variant="outline" onClick={() => setForm({ payerName: data.settings.payer_name || '', payerAccount: data.settings.payer_account || '', accountsEmail: data.settings.accounts_email || '' })}>{data.settings.payer_account ? 'Change' : 'Add'}</Button>}
        </div>
        {!form ? (
          <p className="text-sm text-muted">{data.settings.payer_account ? <>{data.settings.payer_name} · <span className="font-mono">{data.settings.payer_account}</span></> : 'Not set.'} Weekly report emailed to {data.settings.accounts_email || 'nobody yet'}.</p>
        ) : (
          <div className="grid sm:grid-cols-3 gap-3">
            {([['payerName', 'Name on Torqued’s account'], ['payerAccount', 'Account number Torqued pays from'], ['accountsEmail', 'Email the weekly report to']] as const).map(([k, label]) => (
              <label key={k} className="text-xs text-muted">{label}<input className={`${field} mt-1`} autoComplete="off" value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} /></label>
            ))}
            <div className="flex gap-2 sm:col-span-3">
              <Button size="sm" className="bg-torqued-red text-white" disabled={busy} onClick={() => act(async () => { await call('/settings', form); setForm(null); await load(week); })}>Save</Button>
              <Button size="sm" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </section>

      {data.runs.some((r: any) => r.status !== 'draft') && (
        <section className="bg-card border border-border rounded-2xl p-5 space-y-2">
          <h3 className="font-black text-foreground">Past payouts</h3>
          {data.runs.filter((r: any) => r.status !== 'draft').map((r: any) => (
            <details key={r.id} className="border-t border-border pt-2 text-xs">
              <summary className="cursor-pointer text-foreground">Week ending {day(r.week_ending)} · {money(sum(r.payout_items))} · {r.status === 'paid' ? 'Paid' : 'Cancelled'} {when(r.closed_at)} by {r.closed_by}</summary>
              <ul className="mt-2 space-y-1 text-muted">{r.payout_items.map((i: any) => <li key={i.mechanic_id}>{i.workshop_name} · {i.account_no} · <span className="font-mono">{i.bank_account_number}</span> · {money(i.net_cents)}</li>)}</ul>
            </details>
          ))}
        </section>
      )}
    </div>
  );
};
