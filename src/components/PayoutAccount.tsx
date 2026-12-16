import React, { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { mechanicFetch } from '../lib/mechanicFetch';
import { parseNzAccount } from '../lib/nzBank';
import { ddmmyy } from '../lib/payouts';
import { formatCurrency } from '../utils';

interface Payout { weekEnding: string; paidAt: string; jobs: number; gross_cents: number; refunded_cents: number; fee_cents: number; adjustment_cents: number; net_cents: number }
interface Account { accountNo: string; bankName: string | null; bankNumber: string | null; checked: boolean; payouts: Payout[] }

export async function savePayoutAccount(bankName: string, bankNumber: string): Promise<Omit<Account, 'payouts'>> {
  const parsed = parseNzAccount(bankNumber);
  if ('error' in parsed) throw new Error(parsed.error);
  const res = await mechanicFetch('/api/mechanic/payout-account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bankName, bankNumber: parsed.number }) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Could not save your bank account.');
  return d;
}

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

/** The workshop's bank account for payouts, its Torqued account number, and what has been paid. */
export const PayoutAccount: React.FC = () => {
  const [account, setAccount] = useState<Account | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    mechanicFetch('/api/mechanic/payout-account').then(async r => {
      const d = await r.json().catch(() => ({}));
      if (!live) return;
      if (r.ok) setAccount(d); else setError(d.error || 'Could not load your payout details.');
    }).catch(() => live && setError('Could not load your payout details.'));
    return () => { live = false; };
  }, []);

  const save = async () => {
    setBusy(true); setError('');
    try {
      const saved = await savePayoutAccount(name, number);
      setAccount(a => a && { ...a, ...saved }); setEditing(false); setNumber('');
    } catch (e: any) { setError(e?.message || 'Could not save your bank account.'); }
    finally { setBusy(false); }
  };
  const form = editing || (account && !account.bankNumber);

  return (
    <Card className="p-5 space-y-4 bg-card border-border">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Landmark size={18} className="text-torqued-red" />
          <h3 className="text-sm font-black text-foreground">Payout bank account</h3>
        </div>
        {account && <p className="text-xs text-muted">Torqued account <span className="font-mono font-bold text-foreground">{account.accountNo}</span></p>}
      </div>
      {!account && !error && <p className="text-sm text-muted">Loading…</p>}
      {account && !form && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-sm font-bold text-foreground">{account.bankName}</p>
            <p className="text-sm font-mono text-muted">{account.bankNumber}</p>
            {!account.checked && <p className="text-xs text-amber-600 mt-1">We're checking these details before your next payout.</p>}
          </div>
          <Button size="sm" variant="outline" onClick={() => { setName(account.bankName || ''); setEditing(true); setError(''); }}>Change</Button>
        </div>
      )}
      {form && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Legal account name" value={name} placeholder="As shown on your bank statement" autoComplete="off" onChange={e => setName(e.target.value)} />
            <Input label="NZ bank account number" value={number} placeholder="00-0000-0000000-00" inputMode="numeric" autoComplete="off" onChange={e => setNumber(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="bg-torqued-red text-white" disabled={busy || !name.trim() || !number.trim()} onClick={save}>{busy ? 'Saving…' : 'Save bank account'}</Button>
            {editing && <Button size="sm" variant="outline" onClick={() => { setEditing(false); setError(''); }}>Cancel</Button>}
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-xs font-bold text-torqued-red">{error}</p>}
      {account && account.payouts.length === 0 && <p className="text-xs text-muted">Paid weekly for completed jobs your customers paid for through Torqued, less card processing fees.</p>}
      {account && account.payouts.length > 0 && (
        <div className="border-t border-border pt-3 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead><tr className="text-muted">{['Week ending', 'Jobs', 'Collected', 'Refunds', 'Card fees', 'Paid to you', 'Bank code'].map((h, i) => <th key={h} className={`py-1.5 pr-3 font-bold whitespace-nowrap ${i > 0 && i < 6 ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
            <tbody>
              {account.payouts.map(p => (
                <tr key={p.paidAt} className="border-t border-border text-foreground">
                  <td className="py-2 pr-3 whitespace-nowrap">{day(p.weekEnding)}</td>
                  <td className="py-2 pr-3 text-right">{p.jobs}</td>
                  <td className="py-2 pr-3 text-right">{formatCurrency(p.gross_cents / 100)}</td>
                  <td className="py-2 pr-3 text-right">{formatCurrency((p.refunded_cents - p.adjustment_cents) / 100)}</td>
                  <td className="py-2 pr-3 text-right">{formatCurrency(p.fee_cents / 100)}</td>
                  <td className="py-2 pr-3 text-right font-bold">{formatCurrency(p.net_cents / 100)}</td>
                  <td className="py-2 font-mono">{ddmmyy(p.weekEnding)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-muted mt-2">On your bank statement: Particulars Torqued, Code as above, Reference {account.accountNo}.</p>
        </div>
      )}
    </Card>
  );
};
