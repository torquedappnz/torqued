// A car's past history from an import, and the request helper the import screens share.
import React, { useEffect, useState } from 'react';
import { mechanicFetch } from '../lib/mechanicFetch';
import { Card } from './Card';
import { Button } from './Button';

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
