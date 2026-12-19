// Records brought across from another system: search customers, see a car's past history.
import React, { useEffect, useState } from 'react';
import { mechanicFetch } from '../lib/mechanicFetch';
import { Card } from './Card';
import { Button } from './Button';

export interface ImportedCustomer {
  id: string; name: string; company: string | null; phone: string | null; email: string | null;
  account_type: 'individual' | 'business'; on_account: boolean; default_discount_pct: number | null;
  vehicles: { id: string; rego: string | null; make: string | null; model: string | null; year: number | null }[];
}
export const inputCls = 'bg-background border border-border rounded-xl px-3 h-10 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red';
const money = (c: number | null) => c === null || c === undefined ? '' : `$${(c / 100).toLocaleString('en-NZ', { minimumFractionDigits: 2 })}`;
const day = (d: string | null) => d ? d.split('-').reverse().join('/') : 'No date';

export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const r = await mechanicFetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
  return d as T;
}

export function VehicleHistory({ rego, onClose }: { rego: string; onClose: () => void }) {
  const [data, setData] = useState<{ vehicle: any; history: any[] } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/mechanic/records/vehicle?rego=${encodeURIComponent(rego)}`).then(setData).catch(e => setError(e.message)); }, [rego]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Past history for ${rego}`} className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-background border border-border rounded-3xl p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-foreground">{rego}</h3>
            <p className="text-sm text-muted">{data?.vehicle ? [data.vehicle.year, data.vehicle.make, data.vehicle.model].filter(Boolean).join(' ') : 'Imported history'}</p>
          </div>
          <Button variant="outline" size="sm" className="text-foreground border-border" onClick={onClose}>Close</Button>
        </div>
        {error && <p className="text-sm font-bold text-torqued-red">{error}</p>}
        {!data && !error && <p className="text-sm text-muted">Loading…</p>}
        {data && !data.history.length && <p className="text-sm text-muted">No imported history for this plate.</p>}
        {data?.history.map((h, i) => (
          <div key={i} className="border border-border rounded-2xl p-4 space-y-1">
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-bold text-foreground">{h.type} {h.number || ''}</span>
              <span className="text-muted">{day(h.date)}{h.odometer ? ` · ${h.odometer.toLocaleString()} km` : ''}</span>
            </div>
            {h.description && <p className="text-sm text-foreground">{h.description}</p>}
            {h.lines?.map((l: any, n: number) => <p key={n} className="text-xs text-muted">{l.qty ? `${l.qty} × ` : ''}{l.description}{l.total_cents !== null ? ` · ${money(l.total_cents)}` : ''}</p>)}
            <p className="text-xs text-muted">{[h.status, money(h.total_cents)].filter(Boolean).join(' · ')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ImportedRecords({ onBook }: { onBook: (c: ImportedCustomer, rego: string) => void }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<ImportedCustomer[] | null>(null);
  const [loose, setLoose] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [rego, setRego] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    const t = setTimeout(() => {
      api(`/api/mechanic/records?q=${encodeURIComponent(q)}`)
        .then(d => { if (current) { setRows(d.customers); setLoose(d.unowned); setError(''); } })
        .catch(e => { if (current) setError(e.message); });
    }, 250);
    return () => { current = false; clearTimeout(t); };
  }, [q]);
  const change = async (c: ImportedCustomer, patch: Partial<ImportedCustomer>) => {
    try {
      await api('/api/mechanic/records/customer', { id: c.id, ...patch });
      setRows(list => list!.map(x => x.id === c.id ? { ...x, ...patch } : x));
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Card className="p-6 space-y-4">
      <h3 className="text-xl font-bold text-foreground">Imported records</h3>
      <input className={`${inputCls} w-full`} placeholder="Search by name, business, phone, email or plate" aria-label="Search imported records" value={q} onChange={e => setQ(e.target.value)} />
      {error && <p className="text-sm font-bold text-torqued-red">{error}</p>}
      {rows && !rows.length && !loose.length && <p className="text-sm text-muted">{q ? 'No matches.' : 'Nothing imported yet.'}</p>}
      {rows?.map(c => (
        <div key={c.id} className="border border-border rounded-2xl p-4 space-y-3">
          <div className="flex justify-between gap-3 flex-wrap">
            <div>
              <p className="font-bold text-foreground">{c.name}{c.company && c.company !== c.name ? ` · ${c.company}` : ''}</p>
              <p className="text-xs text-muted">{[c.phone, c.email].filter(Boolean).join(' · ') || 'No contact details'}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-xs text-foreground">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={c.account_type === 'business'} onChange={e => change(c, { account_type: e.target.checked ? 'business' : 'individual' })} /> Business</label>
              {c.account_type === 'business' && <label className="flex items-center gap-1.5"><input type="checkbox" checked={c.on_account} onChange={e => change(c, { on_account: e.target.checked })} /> On account</label>}
              <label className="flex items-center gap-1.5">Discount %
                <input className={`${inputCls} w-20 h-8`} inputMode="decimal" defaultValue={c.default_discount_pct ?? ''}
                  onBlur={e => { const v = e.target.value.trim(); if (v !== String(c.default_discount_pct ?? '')) change(c, { default_discount_pct: v === '' ? null : Number(v) }); }} />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {c.vehicles.map(v => (
              <button key={v.id} type="button" disabled={!v.rego} onClick={() => setRego(v.rego)} className="text-left border border-border rounded-xl px-3 py-1.5 text-xs text-foreground hover:border-torqued-red disabled:opacity-60">
                <b>{v.rego || 'No plate'}</b> {[v.year, v.make, v.model].filter(Boolean).join(' ')}
              </button>
            ))}
            <Button size="sm" variant="outline" className="text-foreground border-border" onClick={() => onBook(c, c.vehicles[0]?.rego || '')}>New booking</Button>
          </div>
        </div>
      ))}
      {!!loose.length && <div className="flex flex-wrap gap-2 items-center text-xs text-muted">Cars with no owner on file:
        {loose.map(v => <button key={v.id} type="button" onClick={() => setRego(v.rego)} className="border border-border rounded-xl px-3 py-1.5 text-foreground"><b>{v.rego}</b></button>)}
      </div>}
      {rego && <VehicleHistory rego={rego} onClose={() => setRego(null)} />}
    </Card>
  );
}
